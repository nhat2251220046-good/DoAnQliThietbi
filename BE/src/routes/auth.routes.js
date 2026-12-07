import { Router } from 'express';
import AuthController from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';

const router = Router();

const loginSchema = {
  body: Joi.object({
    identifier: Joi.string().optional(),
    username: Joi.string().optional(),
    email: Joi.string().optional(),
    password: Joi.string().min(4).required(),
  }).or('identifier', 'username', 'email'),
};

const changePasswordSchema = {
  body: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required(),
  }),
};

const forgotPasswordSchema = {
  body: Joi.object({
    email: Joi.string().email().required(),
  }),
};

const resetPasswordSchema = {
  body: Joi.object({
    resetToken: Joi.string().required(),
    newPassword: Joi.string().min(6).required(),
  }),
};

const updateProfileSchema = {
  body: Joi.object({
    full_name: Joi.string().min(2).max(120).optional(),
    email: Joi.string().email().optional(),
    phone: Joi.string().max(20).allow('', null).optional(),
    avatar_url: Joi.string().max(255).allow('', null).optional(),
  }),
};

// Public routes
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/forgot-password', validate(forgotPasswordSchema), AuthController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), AuthController.resetPassword);

// Protected routes
router.post('/logout', authenticate, AuthController.logout);
router.get('/me', authenticate, AuthController.getProfile);
router.put('/me', authenticate, validate(updateProfileSchema), AuthController.updateProfile);
router.put('/change-password', authenticate, validate(changePasswordSchema), AuthController.changePassword);

export default router;

