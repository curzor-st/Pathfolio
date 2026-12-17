import mongoose from 'mongoose';

const internshipSchema = new mongoose.Schema(
  {
    student: {
      type: String,
      required: [true, 'Student owner identifier is required'],
      index: true,
      trim: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters long'],
      maxlength: [255, 'Company name cannot exceed 255 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role title is required'],
      trim: true,
      minlength: [2, 'Role title must be at least 2 characters long'],
      maxlength: [200, 'Role title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Internship description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters long'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      default: null,
      validate: {
        validator: function (val) {
          if (!val || this.isCurrent) return true;
          return new Date(val) >= new Date(this.startDate);
        },
        message: 'End date cannot be prior to start date',
      },
    },
    isCurrent: {
      type: Boolean,
      default: false,
    },
    skillsGained: {
      type: [
        {
          type: String,
          trim: true,
          minlength: 1,
          maxlength: 100,
        },
      ],
      default: [],
    },
    location: {
      type: String,
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters'],
      default: null,
    },
    certificateUrl: {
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

internshipSchema.index({ student: 1, isPrivate: 1, verificationStatus: 1 });

export const Internship = mongoose.models.Internship || mongoose.model('Internship', internshipSchema);
export default Internship;
