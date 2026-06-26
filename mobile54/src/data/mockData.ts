import { EmergencyProfile } from '../types';

export const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const chronicDiseaseOptions = [
  'Diabetes',
  'Hypertension',
  'Heart Disease',
  'Asthma',
  'Epilepsy',
  'None',
  'Other',
];

export const relationshipOptions = [
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Wife',
  'Husband',
  'Friend',
];

export const emptyProfile: EmergencyProfile = {
  user: {
    fullName: '',
    phoneNumber: '',
    password: '',
  },
  vehicle: {
    plateNumber: '',
    vehicleType: '',
    vehicleColor: '',
    manufacturingYear: '',
  },
  medicalProfile: {
    bloodType: '',
    chronicDiseases: [],
    drugAllergies: '',
    currentMedications: '',
    medicalNotes: '',
  },
  emergencyContact: {
    contactName: '',
    contactPhone: '',
    relationship: '',
  },
  consent: {
    accepted: false,
    acceptedAt: '',
  },
  profileCompleted: false,
};

export const sampleProfile: EmergencyProfile = {
  user: {
    fullName: 'Omar Khaled',
    phoneNumber: '0791234567',
    password: 'demo123',
  },
  vehicle: {
    plateNumber: '12-34567',
    vehicleType: 'Toyota Corolla',
    vehicleColor: 'White',
    manufacturingYear: '2020',
  },
  medicalProfile: {
    bloodType: 'O+',
    chronicDiseases: ['Diabetes'],
    drugAllergies: 'Penicillin',
    currentMedications: 'Insulin',
    medicalNotes: 'Avoid penicillin-based medication.',
  },
  emergencyContact: {
    contactName: 'Ahmad Khaled',
    contactPhone: '0797654321',
    relationship: 'Brother',
  },
  consent: {
    accepted: true,
    acceptedAt: new Date().toISOString(),
  },
  profileCompleted: true,
};
