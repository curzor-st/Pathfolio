import mongoose from 'mongoose';

const URL_REGEX = /^https?:\/\/[^\s$.?#].[^\s]*$/i;

const certificateSchema = new mongoose.Schema(
  {
    student: {
      type: String,
      required: [true, 'Student owner identifier is required'],
      index: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Certificate title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters long'],
      maxlength: [255, 'Title cannot exceed 255 characters'],
    },
    issuer: {
      type: String,
      required: [true, 'Issuing organization is required'],
      trim: true,
      minlength: [2, 'Issuer must be at least 2 characters long'],
      maxlength: [255, 'Issuer cannot exceed 255 characters'],
    },
    issueDate: {
      type: Date,
      required: [true, 'Issue date is required'],
    },
    expirationDate: {
      type: Date,
      default: null,
      validate: {
        validator: function (val) {
          if (!val || this.doesNotExpire) return true;
          return new Date(val) >= new Date(this.issueDate);
        },
        message: 'Expiration date cannot be prior to issue date',
      },
    },
    doesNotExpire: {
      type: Boolean,
      default: false,
    },
    credentialId: {
      type: String,
      trim: true,
      maxlength: [255, 'Credential ID cannot exceed 255 characters'],
      default: null,
    },
    credentialUrl: {
      type: String,
      trim: true,
      default: null,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return URL_REGEX.test(v);
        },
        message: props => `"${props.value}" is not a valid credential URL`,
      },
    },
    documentReference: {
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
    verificationRemarks: {
      type: String,
      trim: true,
      maxlength: [1000, 'Remarks cannot exceed 1000 characters'],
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

certificateSchema.index({ student: 1, isPrivate: 1, verificationStatus: 1 });

export const Certificate = mongoose.models.Certificate || mongoose.model('Certificate', certificateSchema);
export default Certificate;
