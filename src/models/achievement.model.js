import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema(
  {
    student: {
      type: String,
      required: [true, 'Student owner identifier is required'],
      index: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Achievement title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters long'],
      maxlength: [255, 'Title cannot exceed 255 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters long'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    organization: {
      type: String,
      required: [true, 'Organization or awarding body is required'],
      trim: true,
      minlength: [2, 'Organization must be at least 2 characters long'],
      maxlength: [255, 'Organization cannot exceed 255 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Award/achievement date is required'],
    },
    evidenceReference: {
      type: String,
      trim: true,
      default: null,
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ['pending', 'verified', 'rejected'],
        message: '{VALUE} is not a valid verification status',
      },
      default: 'pending',
    },
    verifiedBy: {
      type: String,
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    isPrivate: {
      type: Boolean,
      default: true,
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

achievementSchema.index({ student: 1, isPrivate: 1, verificationStatus: 1 });

export const Achievement = mongoose.models.Achievement || mongoose.model('Achievement', achievementSchema);
export default Achievement;
