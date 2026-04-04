const express = require("express");
const router = express.Router();
const User = require("../models/User");

// GET all users
router.get("/", async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST login
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  // Admin hardcoded (fallback)
  if (username === "admin" && password === "admin") {
    const perms = User.defaultPermissions("admin");
    return res.json({
      _id: "admin",
      name: "المدير العام",
      username: "admin",
      role: "admin",
      permissions: perms,
      isActive: true,
    });
  }

  try {
    const user = await User.findOne({ username });
    if (!user || user.password !== password) {
      return res.status(401).json({ message: "اسم المستخدم أو كلمة المرور غير صحيحة" });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: "هذا الحساب موقوف من قبل الإدارة" });
    }
    user.lastLogin = new Date();
    await user.save();
    const { password: _, ...userData } = user.toObject();
    res.json(userData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create user
router.post("/", async (req, res) => {
  try {
    const { name, username, password, role, permissions, notes } = req.body;
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ message: "اسم المستخدم موجود بالفعل" });

    const defaultPerms = User.defaultPermissions(role || "receptionist");
    const user = new User({
      name,
      username,
      password,
      role: role || "receptionist",
      permissions: permissions || defaultPerms,
      notes,
    });
    await user.save();
    const { password: _, ...userData } = user.toObject();
    res.status(201).json(userData);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update user
router.put("/:id", async (req, res) => {
  try {
    const { password, ...rest } = req.body;
    const update = { ...rest };
    if (password && password.trim()) update.password = password;

    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "المستخدم غير موجود" });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE user
router.delete("/:id", async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "تم الحذف" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET default permissions for a role
router.get("/default-permissions/:role", (req, res) => {
  res.json(User.defaultPermissions(req.params.role));
});

module.exports = router;
