import mongoose from 'mongoose';

const patentSchema = new mongoose.Schema(
  {
    student: {
      type: String,
      required: [true, 'Student owner identifier is required'],
      index: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Patent title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters long'],
      maxlength: [300, 'Title cannot exceed 300 characters'],
    },
    inventors: {
      type: [
        {
          type: String,
          trim: true,
          minlength: 1,
        },
      ],
      required: [true, 'At least one inventor is required'],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'At least one inventor must be specified',
      },
    },
    patentNumber: {
      type: String,
      required: [true, 'Application or patent number is required'],
      trim: true,
      maxlength: [100, 'Patent number cannot exceed 100 characters'],
    },
    filingDate: {
      type: Date,
      required: [true, 'Filing date is required'],
    },
    grantDate: {
      type: Date,
      default: null,
      validate: {
        validator: function (val) {
          if (!val) return true;
          return new Date(val) >= new Date(this.filingDate);
        },
        message: 'Grant date cannot be prior to filing date',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['applied', 'pending', 'granted', 'rejected'],
        message: '{VALUE} is not a valid patent status',
      },
      default: 'applied',
    },
    officialReference: {
      type: String,
      trim: true,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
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

patentSchema.index({ student: 1, isPrivate: 1, verificationStatus: 1 });

export const Patent = mongoose.models.Patent || mongoose.model('Patent', patentSchema);
export default Patent;
