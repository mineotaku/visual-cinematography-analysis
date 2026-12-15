import { relations } from 'drizzle-orm';
import {
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// Users table (linked via Firebase Auth UID)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  photoUrl: text('photo_url'),
  role: text('role').notNull().default('Film Student'),
  bio: text('bio').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Images table (stores validated frame metadata and display preview)
export const images = pgTable('images', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  aspectRatio: text('aspect_ratio').notNull(),
  thumbnailData: text('thumbnail_data').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

// Analyses table (master cinematography analysis record)
export const analyses = pgTable('analyses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  imageId: integer('image_id')
    .references(() => images.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('success'),
  processingTimeMs: integer('processing_time_ms').notNull(),
  cameraShot: text('camera_shot').notNull(),
  cameraShotConfidence: real('camera_shot_confidence').notNull(),
  colourStyle: text('colour_style').notNull(),
  colourStyleConfidence: real('colour_style_confidence').notNull(),
  lightingStyle: text('lighting_style').notNull(),
  lightingConfidence: real('lighting_confidence').notNull(),
  emotionPrediction: text('emotion_prediction'),
  emotionStatus: text('emotion_status').notNull(),
  emotionConfidence: real('emotion_confidence'),
  visualMood: text('visual_mood').notNull(),
  brightnessLevel: text('brightness_level').notNull(),
  saturationLevel: text('saturation_level').notNull(),
  contrastLevel: text('contrast_level').notNull(),
  colorTemperature: text('color_temperature').notNull(),
  summaryInsight: text('summary_insight').notNull(),
  detailedReportJson: text('detailed_report_json').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Predictions table (granular per-module model predictions)
export const predictions = pgTable('predictions', {
  id: serial('id').primaryKey(),
  analysisId: integer('analysis_id')
    .references(() => analyses.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull(),
  predictedLabel: text('predicted_label').notNull(),
  confidence: real('confidence').notNull(),
  modelVersion: text('model_version').notNull().default('vca-vision-1.0'),
});

// Colour_Palette table (dominant K-Means colours per analysis)
export const colourPalette = pgTable('colour_palette', {
  id: serial('id').primaryKey(),
  analysisId: integer('analysis_id')
    .references(() => analyses.id, { onDelete: 'cascade' })
    .notNull(),
  hexCode: text('hex_code').notNull(),
  rgbLabel: text('rgb_label').notNull(),
  colorName: text('color_name').notNull(),
  percentage: real('percentage').notNull(),
});

// Drizzle Relations
export const usersRelations = relations(users, ({ many }) => ({
  images: many(images),
  analyses: many(analyses),
}));

export const imagesRelations = relations(images, ({ one, many }) => ({
  user: one(users, {
    fields: [images.userId],
    references: [users.id],
  }),
  analyses: many(analyses),
}));

export const analysesRelations = relations(analyses, ({ one, many }) => ({
  user: one(users, {
    fields: [analyses.userId],
    references: [users.id],
  }),
  image: one(images, {
    fields: [analyses.imageId],
    references: [images.id],
  }),
  predictions: many(predictions),
  colourPalette: many(colourPalette),
}));

export const predictionsRelations = relations(predictions, ({ one }) => ({
  analysis: one(analyses, {
    fields: [predictions.analysisId],
    references: [analyses.id],
  }),
}));

export const colourPaletteRelations = relations(colourPalette, ({ one }) => ({
  analysis: one(analyses, {
    fields: [colourPalette.analysisId],
    references: [analyses.id],
  }),
}));
