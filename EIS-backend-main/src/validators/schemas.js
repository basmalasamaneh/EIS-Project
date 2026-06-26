const Joi = require('joi');

// Auth Validators
const registerSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
  phone: Joi.string().pattern(/^[0-9]{9,15}$/).required(),
  password: Joi.string().min(8).max(100).required(),
  role: Joi.string().valid('admin', 'dispatcher').optional().default('admin')
});

const loginSchema = Joi.object({
  phone: Joi.string().pattern(/^[0-9]{9,15}$/).required(),
  password: Joi.string().required()
});

const forgotPasswordSchema = Joi.object({
  phone: Joi.string().pattern(/^[0-9]{9,15}$/).required()
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string().min(8).max(100).required()
});

// Mobile Registration Validators
const mobileRegisterStep1Schema = Joi.object({
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
  phone: Joi.string().pattern(/^[0-9]{9,15}$/).required(),
  password: Joi.string().min(8).max(100).required(),
  passwordConfirm: Joi.string().required().valid(Joi.ref('password'))
});

const mobileRegisterStep3Schema = Joi.object({
  dob: Joi.date().optional(),
  dateOfBirth: Joi.date().optional(),
  gender: Joi.string().valid('male', 'female', 'other').required(),
  emergencyContact: Joi.string().min(5).optional(),
  emergencyContactName: Joi.string().allow('').optional(),
  emergencyContactPhone: Joi.string().min(5).optional(),
  emergencyContactRelationship: Joi.string().allow('').optional(),
  bloodType: Joi.string().allow('').optional(),
  chronicDisease: Joi.string().optional(),
  otherNotes: Joi.string().max(500).optional(),
  medicalNotes: Joi.string().max(500).optional(),
  drugAllergies: Joi.string().allow('').optional(),
  currentMedications: Joi.string().allow('').optional(),
  vehicleNumber: Joi.string().optional(),
  vehiclePlate: Joi.string().optional(),
  vehicleType: Joi.string().allow('').optional(),
  vehicleColor: Joi.string().allow('').optional(),
  vehicleYear: Joi.string().allow('').optional()
}).or('dob', 'dateOfBirth').or('emergencyContact', 'emergencyContactPhone');

const mobileRegisterStep4Schema = Joi.object({
  gpsEnabled: Joi.boolean().required()
});

// Mobile Reports Validators
const mobileReportIncidentSchema = Joi.object({
  description: Joi.string().max(1000).optional(),
  location: Joi.object({
    latitude: Joi.number().required(),
    longitude: Joi.number().required(),
    address: Joi.string().optional()
  }).optional()
});

const mobileRequestHelpSchema = Joi.object({
  // No required fields - just send user location from header
});

const createEmergencyAlertSchema = Joi.object({
  driverId: Joi.alternatives().try(Joi.number().integer().positive(), Joi.string().trim()).optional(),
  phoneNumber: Joi.string().trim().min(5).optional(),
  plateNumber: Joi.string().trim().min(1).required(),
  latitude: Joi.number().min(-90).max(90).allow(null).optional(),
  longitude: Joi.number().min(-180).max(180).allow(null).optional()
});

const updateEmergencyAlertStatusSchema = Joi.object({
  status: Joi.string().trim().uppercase().valid('PENDING', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED').required()
});

// User Profile Validators
const updateUserProfileSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).optional(),
  lastName: Joi.string().min(2).max(50).optional(),
  dob: Joi.date().optional(),
  dateOfBirth: Joi.date().optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  emergencyContact: Joi.string().min(5).optional(),
  emergencyContactName: Joi.string().allow('').optional(),
  emergencyContactPhone: Joi.string().min(5).optional(),
  emergencyContactRelationship: Joi.string().allow('').optional(),
  bloodType: Joi.string().allow('').optional(),
  chronicDisease: Joi.string().optional(),
  medicalConditions: Joi.object().optional(),
  medicalNotes: Joi.string().max(500).optional(),
  otherNotes: Joi.string().max(500).optional(),
  drugAllergies: Joi.string().allow('').optional(),
  currentMedications: Joi.string().allow('').optional(),
  vehicleNumber: Joi.string().optional(),
  vehiclePlate: Joi.string().optional(),
  vehicleType: Joi.string().allow('').optional(),
  vehicleColor: Joi.string().allow('').optional(),
  vehicleYear: Joi.string().allow('').optional(),
  gpsEnabled: Joi.boolean().optional()
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).max(100).required(),
  confirmPassword: Joi.string().required().valid(Joi.ref('newPassword'))
});

// Admin Validators
const dispatchReportSchema = Joi.object({
  reportId: Joi.number().required(),
  agencies: Joi.array()
    .items(Joi.string().valid('ambulance', 'fire', 'police', 'civil_defense', 'insurance'))
    .min(1)
    .required()
});

const approveReportSchema = Joi.object({
  reportId: Joi.number().required()
});

const rejectReportSchema = Joi.object({
  reportId: Joi.number().required(),
  reason: Joi.string().max(500).optional()
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  mobileRegisterStep1Schema,
  mobileRegisterStep3Schema,
  mobileRegisterStep4Schema,
  mobileReportIncidentSchema,
  mobileRequestHelpSchema,
  createEmergencyAlertSchema,
  updateEmergencyAlertStatusSchema,
  updateUserProfileSchema,
  changePasswordSchema,
  dispatchReportSchema,
  approveReportSchema,
  rejectReportSchema
};
