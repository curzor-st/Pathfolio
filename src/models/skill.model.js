import mongoose from 'mongoose';

export const SKILL_CATEGORIES = [
  'programming',
  'frontend',
  'backend',
  'database',
  'tools',
  'soft skills',
];

export const PROFICIENCY_LEVELS = [
  'beginner',
  'intermediate',
  'advanced',
  'expert',
];

const skillSchema = new mongoose.Schema(
  {
    student: {
      type: String,
      required: [true, 'Student owner identifier is required'],
      index: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Skill name is required'],
      trim: true,
      minlength: [1, 'Skill name must be at least 1 character long'],
      maxlength: [100, 'Skill name cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Skill category is required'],
      trim: true,
      lowercase: true,
      enum: {
        values: SKILL_CATEGORIES,
        message: 'Invalid category "{VALUE}". Allowed: ' + SKILL_CATEGORIES.join(', '),
      },
    },
    proficiencyLevel: {
      type: String,
      trim: true,
      lowercase: true,
      enum: {
        values: PROFICIENCY_LEVELS,
        message: 'Invalid proficiency level "{VALUE}". Allowed: ' + PROFICIENCY_LEVELS.join(', '),
      },
      default: 'intermediate',
    },
    yearsOfExperience: {
      type: Number,
      min: [0, 'Years of experience cannot be negative'],
      max: [50, 'Years of experience cannot exceed 50'],
      default: null,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound index to prevent duplicate skill names for the same student
skillSchema.index({ student: 1, name: 1 }, { unique: true });

export const Skill = mongoose.models.Skill || mongoose.model('Skill', skillSchema);
export default Skill;
