/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CollectionFolder {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  createdBy: string;
  imageUrl?: string;
  fontColor?: string; // "white" | "rose" | "blue" | "emerald" | "amber"
  fontStyle?: string; // "sans" | "serif" | "mono" | "grotesk"
  imageRatio?: string; // "square" | "portrait" | "tall" | "wide"
  imageFit?: "cover" | "contain"; // Image object-fit styling
  type?: "affiliate" | "blog"; // Differentiate folders
}

export interface ProductPost {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  videoUrl?: string;
  affiliateLink: string;
  affiliateLink2?: string;
  affiliateLink3?: string;
  price: string;
  folderId: string; // Foreign key referencing CollectionFolder
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  authorId: string;
  authorEmail: string;
  fontColor?: string; // Custom font color chosen on upload
  fontStyle?: string; // Custom font style chosen on upload
  imageRatio?: string; // Custom image aspect ratio chosen on upload/edit
  imageFit?: "cover" | "contain"; // Image object-fit styling chosen on upload/edit
  type?: "affiliate" | "blog"; // Differentiate posts
  additionalImages?: string[]; // Multiple images for carousel
}

export interface LikeEngagement {
  userId: string;
  userEmail: string;
  postId: string;
  createdAt: string;
}

export interface CommentEngagement {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userEmail: string;
  text: string;
  createdAt: string;
}

export interface UserSession {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
  isAdmin: boolean;
}

export interface LoginHistoryEntry {
  email: string;
  displayName: string;
  timestamp: string;
  method: "Google" | "Email" | "Guest";
}

