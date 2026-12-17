import mongoose from 'mongoose';

const publicationSchema = new mongoose.Schema(
  {
    student: {
      type: String,
      required: [true, 'Student owner identifier is required'],
      index: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Publication title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters long'],
      maxlength: [300, 'Title cannot exceed 300 characters'],
    },
    authors: {
      type: [
        {
          type: String,
          trim: true,
          minlength: 1,
        },
      ],
      required: [true, 'At least one author is required'],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'At least one author must be specified',
      },
    },
    venue: {
      type: String,
      required: [true, 'Venue, conference, or publisher is required'],
      trim: true,
      minlength: [2, 'Venue must be at least 2 characters long'],
      maxlength: [255, 'Venue cannot exceed 255 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Publication date is required'],
    },
    doiUrl: {
      type: String,
      trim: true,
      default: null,
    },
    abstract: {
      type: String,
      trim: true,
      maxlength: [5000, 'Abstract cannot exceed 5000 characters'],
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

publicationSchema.index({ student: 1, isPrivate: 1, verificationStatus: 1 });

export const Publication = mongoose.models.Publication || mongoose.model('Publication', publicationSchema);
export default Publication;
