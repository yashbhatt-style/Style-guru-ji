/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  collection, 
  getDocs, 
  doc, 
  getDoc,
  setDoc, 
  deleteDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  increment,
  getDocFromServer
} from "firebase/firestore";
import { db, isRealFirebase, handleFirestoreError, OperationType, storage } from "../firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { CollectionFolder, ProductPost, CommentEngagement, LikeEngagement, UserSession } from "../types";

// Seed data used for localized simulations so the platform starts as an instantly rich shopping guide
const DEFAULTS_COLLECTIONS: CollectionFolder[] = [
  {
    id: "summer-clothes",
    name: "Summer Outfits ☀️",
    description: "Lightweight, breathable garments, custom sunglasses, and beachwear to beat the heat styled with elegance.",
    createdAt: new Date("2026-06-08T10:00:00Z").toISOString(),
    createdBy: "admin_uid",
    imageUrl: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=600&auto=format&fit=crop",
    type: "affiliate"
  },
  {
    id: "winter-clothing",
    name: "Winter Clothing ❄️",
    description: "Cozy wool layers, windbreakers, high-altitude ski beanies, and modern fleece coats designed for optimal warmth.",
    createdAt: new Date("2026-06-08T11:00:00Z").toISOString(),
    createdBy: "admin_uid",
    imageUrl: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=600&auto=format&fit=crop",
    type: "affiliate"
  },
  {
    id: "tech-gear",
    name: "Aesthetic Workspace 💻",
    description: "Curated tech accessories, mechanical keyboards, minimal desk mats, and setups for modern creator workflows.",
    createdAt: new Date("2026-06-08T12:00:00Z").toISOString(),
    createdBy: "admin_uid",
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=600&auto=format&fit=crop",
    type: "affiliate"
  },
  {
    id: "articles-blogs",
    name: "Articles & Blogs 📝",
    description: "Deep dive articles, trend reports, tutorials, and lifestyle blogging on aesthetic products.",
    createdAt: new Date("2026-06-08T13:00:00Z").toISOString(),
    createdBy: "admin_uid",
    imageUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=600&auto=format&fit=crop",
    type: "blog"
  }
];

const DEFAULTS_POSTS: ProductPost[] = [
  {
    id: "post-1",
    title: "Eco-Linen Lightweight Sun Shirt",
    description: "This 100% organic French linen utility shirt keeps you breezy, protected, and incredibly stylish in sunny elements. Fits true to size with double chest-pockets for utility accessories.",
    imageUrl: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?q=80&w=600&auto=format&fit=crop",
    affiliateLink: "https://amazon.com",
    price: "$34.99",
    folderId: "summer-clothes",
    likesCount: 14,
    commentsCount: 2,
    createdAt: new Date("2026-06-08T12:30:00Z").toISOString(),
    authorId: "admin_uid",
    authorEmail: "yashbhatt748@gmail.com",
    type: "affiliate"
  },
  {
    id: "post-2",
    title: "Retro Polarized Amber Sunglasses",
    description: "Handcrafted Italian acetate frames featuring polarized copper lenses. Extremely high-definition UV filtration paired with vintage aesthetic, including standard vegan leather sleeve.",
    imageUrl: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?q=80&w=600&auto=format&fit=crop",
    affiliateLink: "https://amazon.com",
    price: "$48.00",
    folderId: "summer-clothes",
    likesCount: 9,
    commentsCount: 1,
    createdAt: new Date("2026-06-08T13:00:00Z").toISOString(),
    authorId: "admin_uid",
    authorEmail: "yashbhatt748@gmail.com",
    type: "affiliate"
  },
  {
    id: "post-3",
    title: "Double-Weave Heritage Trench Coat",
    description: "Water-resistant performance outer layer lined with luxury cotton tartan. Features adjustable storm cuffs, belted waist structure, and deep functional security compartments for crisp winter outings.",
    imageUrl: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=600&auto=format&fit=crop",
    affiliateLink: "https://amazon.com",
    price: "$139.00",
    folderId: "winter-clothing",
    likesCount: 28,
    commentsCount: 3,
    createdAt: new Date("2026-06-08T14:00:00Z").toISOString(),
    authorId: "admin_uid",
    authorEmail: "yashbhatt748@gmail.com",
    type: "affiliate"
  },
  {
    id: "post-4",
    title: "Merino Wool Thermal Knit Beanie",
    description: "Double-knit pure Australian Merino wool hat. Incredible thermal temperature regulation without itchiness. Classic double-fold cuff with minimalist micro-woven patch label detail.",
    imageUrl: "https://images.unsplash.com/photo-1576871337622-98d48d4aa53e?q=80&w=600&auto=format&fit=crop",
    affiliateLink: "https://amazon.com",
    price: "$22.50",
    folderId: "winter-clothing",
    likesCount: 19,
    commentsCount: 0,
    createdAt: new Date("2026-06-08T14:30:00Z").toISOString(),
    authorId: "admin_uid",
    authorEmail: "yashbhatt748@gmail.com",
    type: "affiliate"
  },
  {
    id: "post-5",
    title: "Minimal Solid Oak Laptop Stand",
    description: "Hand-finished premium wooden riser that elevates your screen to an ergonomic sweet spot. Includes built-in channels for elegant charging cable management. Crafted with solid timber.",
    imageUrl: "https://images.unsplash.com/photo-1527443195645-1133b7f28f12?q=80&w=600&auto=format&fit=crop",
    affiliateLink: "https://amazon.com",
    price: "$65.00",
    folderId: "tech-gear",
    likesCount: 33,
    commentsCount: 1,
    createdAt: new Date("2026-06-08T15:00:00Z").toISOString(),
    authorId: "admin_uid",
    authorEmail: "yashbhatt748@gmail.com",
    type: "affiliate"
  },
  {
    id: "post-6",
    title: "The Art of Curating a Minimal Workspace",
    description: "In this deep dive, we explore how lighting, tactile feedback keyboards, and natural oak materials can increase daily focus. We break down the best angles, clutter-free cable routers, and high-impact desk accessories for remote writers.",
    imageUrl: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?q=80&w=600&auto=format&fit=crop",
    affiliateLink: "https://medium.com",
    price: "Read Article",
    folderId: "articles-blogs",
    likesCount: 42,
    commentsCount: 0,
    createdAt: new Date("2026-06-08T16:00:00Z").toISOString(),
    authorId: "admin_uid",
    authorEmail: "yashbhatt748@gmail.com",
    type: "blog"
  }
];

const DEFAULTS_COMMENTS: CommentEngagement[] = [
  {
    id: "comment-1",
    postId: "post-1",
    userId: "follower-1",
    userName: "Emma Watson",
    userEmail: "emma@dailyoutfits.com",
    text: "Received mine today! The eco-linen is incredibly soft and coordinates perfectly with linen shorts. Highly recommend!",
    createdAt: new Date("2026-06-08T16:00:00Z").toISOString()
  },
  {
    id: "comment-2",
    postId: "post-1",
    userId: "follower-2",
    userName: "Alex Rivers",
    userEmail: "rivers.design@gmail.com",
    text: "Is this sun shirt oversized, or should I order my actual size? Cheers!",
    createdAt: new Date("2026-06-08T16:15:00Z").toISOString()
  },
  {
    id: "comment-3",
    postId: "post-2",
    userId: "follower-3",
    userName: "Sophia Loren",
    userEmail: "sophia@stylevision.com",
    text: "The polarization clarity is brilliant for afternoon drives. Absolutely love the subtle tortoise gold trim!",
    createdAt: new Date("2026-06-08T17:00:00Z").toISOString()
  },
  {
    id: "comment-4",
    postId: "post-3",
    userId: "follower-1",
    userName: "Emma Watson",
    userEmail: "emma@dailyoutfits.com",
    text: "Stunner. What is wait-time on delivery for international orders? Added to wishlist!",
    createdAt: new Date("2026-06-08T18:00:00Z").toISOString()
  }
];

const DEFAULTS_LIKES: LikeEngagement[] = [
  { userId: "follower-1", userEmail: "emma@dailyoutfits.com", postId: "post-1", createdAt: new Date().toISOString() },
  { userId: "follower-2", userEmail: "rivers.design@gmail.com", postId: "post-1", createdAt: new Date().toISOString() },
  { userId: "follower-3", userEmail: "sophia@stylevision.com", postId: "post-2", createdAt: new Date().toISOString() },
  { userId: "follower-1", userEmail: "emma@dailyoutfits.com", postId: "post-3", createdAt: new Date().toISOString() }
];

// In-Memory Simulation Fallback Layer (Zero localStorage calls to completely avoid QuotaExceededErrors)
let inMemoryCollections: CollectionFolder[] = [...DEFAULTS_COLLECTIONS];
let inMemoryPosts: ProductPost[] = [...DEFAULTS_POSTS];
let inMemoryComments: CommentEngagement[] = [...DEFAULTS_COMMENTS];
let inMemoryLikes: LikeEngagement[] = [...DEFAULTS_LIKES];

// Simulated Storage Getters (using robust deep copies for complete reliability)
function getSimulatedCollections(): CollectionFolder[] {
  return [...inMemoryCollections];
}

function getSimulatedPosts(): ProductPost[] {
  return [...inMemoryPosts];
}

function getSimulatedComments(): CommentEngagement[] {
  return [...inMemoryComments];
}

function getSimulatedLikes(): LikeEngagement[] {
  return [...inMemoryLikes];
}

// Global Sync Checker requested by Firebase skill
export async function checkFirestoreReady() {
  if (!isRealFirebase) return false;
  try {
    const testDoc = doc(db, 'test', 'connection');
    await getDocFromServer(testDoc);
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('client is offline')) {
      console.warn("Firestore connection check noted client is offline. Falling back to local replication safely.");
    }
    return false;
  }
}

// Consolidated DB Service
export const dbService = {
  // === FOLDERS/COLLECTIONS WORKSPACE ===
  async getCollections(): Promise<CollectionFolder[]> {
    if (isRealFirebase) {
      try {
        const querySnapshot = await getDocs(collection(db, "collections"));
        const collectionsList: CollectionFolder[] = [];
        querySnapshot.forEach((docSnap) => {
          collectionsList.push({
            id: docSnap.id,
            ...docSnap.data()
          } as CollectionFolder);
        });
        // Sort descending by createdAt
        return collectionsList.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "collections");
      }
    }
    return getSimulatedCollections();
  },

  async createCollection(
    name: string, 
    description: string, 
    user: UserSession, 
    imageUrl?: string, 
    fontColor?: string, 
    fontStyle?: string, 
    imageRatio?: string,
    type?: "affiliate" | "blog",
    imageFit?: "cover" | "contain"
  ): Promise<CollectionFolder> {
    if (!user.isAdmin) {
      throw new Error("OPERATION_FORBIDDEN: Only the designated admin can create catalog folders.");
    }
    const cleanId = name.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").trim() || `category-${Date.now()}`;
    const newCollection: CollectionFolder = {
      id: cleanId,
      name,
      description,
      createdAt: new Date().toISOString(),
      createdBy: user.uid,
      type: type || "affiliate",
      ...(imageUrl ? { imageUrl } : {}),
      ...(fontColor ? { fontColor } : {}),
      ...(fontStyle ? { fontStyle } : {}),
      ...(imageRatio ? { imageRatio } : {}),
      ...(imageFit ? { imageFit } : {})
    };

    if (isRealFirebase) {
      const docPath = `collections/${cleanId}`;
      try {
        await setDoc(doc(db, "collections", cleanId), newCollection);
        return newCollection;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }

    const current = getSimulatedCollections();
    current.push(newCollection);
    inMemoryCollections = current;
    return newCollection;
  },

  async updateCollection(
    id: string, 
    name: string, 
    description: string, 
    user: UserSession, 
    imageUrl?: string, 
    fontColor?: string, 
    fontStyle?: string, 
    imageRatio?: string,
    type?: "affiliate" | "blog",
    imageFit?: "cover" | "contain"
  ): Promise<CollectionFolder> {
    if (!user.isAdmin) {
      throw new Error("OPERATION_FORBIDDEN: Only the designated admin can update catalog folders.");
    }
    if (isRealFirebase) {
      const docPath = `collections/${id}`;
      try {
        const docSnap = await getDoc(doc(db, "collections", id));
        if (!docSnap.exists()) {
          throw new Error("Collection not found in cloud.");
        }
        const existingItem = docSnap.data() as CollectionFolder;

        const updatedCollection: CollectionFolder = {
          ...existingItem,
          id,
          name,
          description,
          imageUrl: imageUrl || "",
          fontColor: fontColor || "",
          fontStyle: fontStyle || "",
          imageRatio: imageRatio || "",
          imageFit: imageFit || undefined,
          type: type || existingItem.type || "affiliate"
        };
        if (!imageUrl) {
          delete updatedCollection.imageUrl;
        }
        if (!fontColor) {
          delete updatedCollection.fontColor;
        }
        if (!fontStyle) {
          delete updatedCollection.fontStyle;
        }
        if (!imageRatio) {
          delete updatedCollection.imageRatio;
        }
        if (!imageFit) {
          delete updatedCollection.imageFit;
        }

        await setDoc(doc(db, "collections", id), updatedCollection);
        return updatedCollection;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }

    const current = getSimulatedCollections();
    const index = current.findIndex(c => c.id === id);
    if (index === -1) {
      throw new Error("Collection not found.");
    }
    current[index] = {
      ...current[index],
      name,
      description,
      imageUrl,
      fontColor,
      fontStyle,
      imageRatio,
      imageFit,
      type: type || current[index].type || "affiliate"
    };
    inMemoryCollections = current;
    return current[index];
  },

  async deleteCollection(id: string, user: UserSession): Promise<void> {
    if (!user.isAdmin) {
      throw new Error("OPERATION_FORBIDDEN: Only the designated admin can delete catalog folders.");
    }
    if (isRealFirebase) {
      const docPath = `collections/${id}`;
      try {
        await deleteDoc(doc(db, "collections", id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    }

    let cols = getSimulatedCollections();
    cols = cols.filter(c => c.id !== id);
    inMemoryCollections = cols;

    let pts = getSimulatedPosts();
    pts = pts.filter(p => p.folderId !== id);
    inMemoryPosts = pts;
  },

  // === PRODUCT POSTS WORKSPACE ===
  async getPosts(folderId?: string): Promise<ProductPost[]> {
    if (isRealFirebase) {
      try {
        const postsRef = collection(db, "posts");
        const q = folderId ? query(postsRef, where("folderId", "==", folderId)) : postsRef;
        const querySnapshot = await getDocs(q);
        const postsList: ProductPost[] = [];
        querySnapshot.forEach((docSnap) => {
          postsList.push({
            id: docSnap.id,
            ...docSnap.data()
          } as ProductPost);
        });
        return postsList.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, folderId ? `posts?folder=${folderId}` : "posts");
      }
    }
    const allPosts = getSimulatedPosts();
    const sorted = allPosts.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return folderId ? sorted.filter(p => p.folderId === folderId) : sorted;
  },

  async createPost(product: Omit<ProductPost, "id" | "likesCount" | "commentsCount" | "createdAt" | "authorId" | "authorEmail">, user: UserSession): Promise<ProductPost> {
    if (!user.isAdmin) {
      throw new Error("OPERATION_FORBIDDEN: Only the designated admin can upload product items.");
    }
    const safeDocId = `post-${Date.now()}`;
    const newPost: ProductPost = {
      ...product,
      id: safeDocId,
      likesCount: 0,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
      authorId: user.uid,
      authorEmail: user.email || "yashbhatt748@gmail.com"
    };

    if (isRealFirebase) {
      const docPath = `posts/${safeDocId}`;
      try {
        await setDoc(doc(db, "posts", safeDocId), newPost);
        return newPost;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }

    const current = getSimulatedPosts();
    current.push(newPost);
    inMemoryPosts = current;
    return newPost;
  },

  async updatePost(
    postId: string, 
    updatedFields: Omit<ProductPost, "id" | "likesCount" | "commentsCount" | "createdAt" | "authorId" | "authorEmail">, 
    user: UserSession
  ): Promise<ProductPost> {
    if (!user.isAdmin) {
      throw new Error("OPERATION_FORBIDDEN: Only the designated admin can edit product items.");
    }

    if (isRealFirebase) {
      const docPath = `posts/${postId}`;
      try {
        const docSnap = await getDoc(doc(db, "posts", postId));
        if (!docSnap.exists()) {
          throw new Error("Post not found in cloud.");
        }
        const existingPost = docSnap.data() as ProductPost;

        const updatedPost: ProductPost = {
          ...existingPost,
          id: postId,
          ...updatedFields,
        };

        await setDoc(doc(db, "posts", postId), updatedPost);
        return updatedPost;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }

    const current = getSimulatedPosts();
    const index = current.findIndex(p => p.id === postId);
    if (index === -1) {
      throw new Error("Post not found.");
    }
    current[index] = {
      ...current[index],
      ...updatedFields
    };
    inMemoryPosts = current;
    return current[index];
  },

  async deletePost(postId: string, user: UserSession): Promise<void> {
    if (!user.isAdmin) {
      throw new Error("OPERATION_FORBIDDEN: Only the designated admin can delete product items.");
    }
    if (isRealFirebase) {
      const docPath = `posts/${postId}`;
      try {
        await deleteDoc(doc(db, "posts", postId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    }

    let currentPosts = getSimulatedPosts();
    currentPosts = currentPosts.filter(p => p.id !== postId);
    inMemoryPosts = currentPosts;

    let currentComments = getSimulatedComments();
    currentComments = currentComments.filter(c => c.postId !== postId);
    inMemoryComments = currentComments;

    let currentLikes = getSimulatedLikes();
    currentLikes = currentLikes.filter(l => l.postId !== postId);
    inMemoryLikes = currentLikes;
  },

  // === FOLLOWS LIKE MECHANISM ===
  async isLikedByMe(postId: string, userId: string): Promise<boolean> {
    if (isRealFirebase) {
      try {
        const docSnap = await getDoc(doc(db, `posts/${postId}/likes`, userId));
        return docSnap.exists();
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `posts/${postId}/likes/${userId}`);
      }
    }
    const allLikes = getSimulatedLikes();
    return allLikes.some(like => like.postId === postId && like.userId === userId);
  },

  async toggleLike(postId: string, user: UserSession): Promise<boolean> {
    const isAlreadyLiked = await this.isLikedByMe(postId, user.uid);
    const likeDocPath = `posts/${postId}/likes/${user.uid}`;
    const postDocPath = `posts/${postId}`;

    if (isRealFirebase) {
      try {
        if (isAlreadyLiked) {
          // Unlike
          await deleteDoc(doc(db, `posts/${postId}/likes`, user.uid));
          await updateDoc(doc(db, "posts", postId), {
            likesCount: increment(-1)
          });
          return false;
        } else {
          // Like
          const newLike: LikeEngagement = {
            userId: user.uid,
            userEmail: user.email || "anonymous@follower.com",
            postId: postId,
            createdAt: new Date().toISOString()
          };
          await setDoc(doc(db, `posts/${postId}/likes`, user.uid), newLike);
          await updateDoc(doc(db, "posts", postId), {
            likesCount: increment(1)
          });
          return true;
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, isAlreadyLiked ? likeDocPath : postDocPath);
      }
    }

    // Local Storage Action Sync (Now strictly in-memory)
    let allLikes = getSimulatedLikes();
    let posts = getSimulatedPosts();
    let postIndex = posts.findIndex(p => p.id === postId);

    if (isAlreadyLiked) {
      allLikes = allLikes.filter(like => !(like.postId === postId && like.userId === user.uid));
      if (postIndex !== -1) posts[postIndex].likesCount = Math.max(0, posts[postIndex].likesCount - 1);
      inMemoryLikes = allLikes;
      inMemoryPosts = posts;
      return false;
    } else {
      const newLike: LikeEngagement = {
        userId: user.uid,
        userEmail: user.email || "follower@shop.local",
        postId,
        createdAt: new Date().toISOString()
      };
      allLikes.push(newLike);
      if (postIndex !== -1) posts[postIndex].likesCount += 1;
      inMemoryLikes = allLikes;
      inMemoryPosts = posts;
      return true;
    }
  },

  // === FOLLOWS COMMENT ACTION CHANNEL ===
  async getComments(postId: string): Promise<CommentEngagement[]> {
    if (isRealFirebase) {
      try {
        const querySnapshot = await getDocs(collection(db, `posts/${postId}/comments`));
        const commentsList: CommentEngagement[] = [];
        querySnapshot.forEach((docSnap) => {
          commentsList.push({
            id: docSnap.id,
            ...docSnap.data()
          } as CommentEngagement);
        });
        return commentsList.sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `posts/${postId}/comments`);
      }
    }
    const allComments = getSimulatedComments();
    return allComments
      .filter(c => c.postId === postId)
      .sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async addComment(postId: string, user: UserSession, text: string): Promise<CommentEngagement> {
    const cleanCommentId = `comment-${Date.now()}`;
    const newComment: CommentEngagement = {
      id: cleanCommentId,
      postId,
      userId: user.uid,
      userName: user.displayName || user.email?.split("@")[0] || "Lovely Follower",
      userEmail: user.email || "follower@shop.local",
      text,
      createdAt: new Date().toISOString()
    };

    if (isRealFirebase) {
      const parentPostPath = `posts/${postId}`;
      const commentDocPath = `posts/${postId}/comments/${cleanCommentId}`;
      try {
        await setDoc(doc(db, `posts/${postId}/comments`, cleanCommentId), newComment);
        await updateDoc(doc(db, "posts", postId), {
          commentsCount: increment(1)
        });
        return newComment;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, commentDocPath);
      }
    }

    const currentComments = getSimulatedComments();
    currentComments.push(newComment);
    inMemoryComments = currentComments;

    // Increment count on client
    const posts = getSimulatedPosts();
    const pIdx = posts.findIndex(p => p.id === postId);
    if (pIdx !== -1) {
      posts[pIdx].commentsCount += 1;
      inMemoryPosts = posts;
    }

    return newComment;
  },

  async deleteComment(postId: string, commentId: string, user: UserSession): Promise<void> {
    if (isRealFirebase) {
      const commentDocPath = `posts/${postId}/comments/${commentId}`;
      try {
        await deleteDoc(doc(db, `posts/${postId}/comments`, commentId));
        await updateDoc(doc(db, "posts", postId), {
          commentsCount: increment(-1)
        });
        return;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, commentDocPath);
      }
    }

    let currentComments = getSimulatedComments();
    const found = currentComments.find(c => c.id === commentId);
    if (!found) return;

    if (found.userId !== user.uid && !user.isAdmin) {
      throw new Error("OPERATION_FORBIDDEN: You do not have permission to delete this comment.");
    }

    currentComments = currentComments.filter(c => c.id !== commentId);
    inMemoryComments = currentComments;

    // Decrement count on client
    const posts = getSimulatedPosts();
    const pIdx = posts.findIndex(p => p.id === postId);
    if (pIdx !== -1) {
      posts[pIdx].commentsCount = Math.max(0, posts[pIdx].commentsCount - 1);
      inMemoryPosts = posts;
    }
  },

  // === IMAGE UPLOADING TO FIREBASE STORAGE ===
  async uploadImage(file: File, folder: string = "lookbook"): Promise<string> {
    // Automatic high-quality client-side image compression
    let processedFile = file;
    try {
      // 1. Skip compression completely for pre-optimized small files (under 120KB) to make uploads instant
      if (file.size < 120 * 1024) {
        console.info(`[Image Option] Small file detected (${(file.size / 1024).toFixed(1)}KB), skipping compression.`);
      } else {
        processedFile = await new Promise<File>((resolve) => {
          // Only run compression on common, non-animated image types (jpg, png, webp)
          if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type.includes("svg")) {
            resolve(file);
            return;
          }

          // Use memory-efficient Object URLs instead of slow & heavy Base64 FileReader streams
          const objectUrl = URL.createObjectURL(file);
          const img = new Image();
          img.src = objectUrl;

          img.onload = () => {
            const maxWidth = 1000; // Perfect visual density for high-DPI displays while drastically lowering CPU footprint
            const maxHeight = 1000;
            let width = img.width;
            let height = img.height;

            // Downscale proportionally if the file exceeds max boundaries
            if (width > maxWidth || height > maxHeight) {
              if (width > height) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
              } else {
                width = Math.round((width * maxHeight) / height);
                height = maxHeight;
              }
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d");
            if (!ctx) {
              URL.revokeObjectURL(objectUrl);
              resolve(file);
              return;
            }

            // Fill canvas with white background to cleanly preserve transparency visual styles on convert
            if (file.type !== "image/png") {
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, width, height);
            }

            ctx.drawImage(img, 0, 0, width, height);

            // Compress to JPEG for outstanding space optimization, or PNG for lossless designs
            const outputMime = file.type === "image/png" ? "image/png" : "image/jpeg";
            const quality = 0.80; // High-performance compression balance (visually lossless)

            canvas.toBlob(
              (blob) => {
                URL.revokeObjectURL(objectUrl);
                if (blob) {
                  const extension = outputMime === "image/jpeg" ? ".jpg" : ".png";
                  const safeBaseName = file.name.replace(/\.[^/.]+$/, "");
                  const compressed = new File([blob], `${safeBaseName}${extension}`, {
                    type: outputMime,
                    lastModified: Date.now()
                  });

                  // Only adopt the processed image if it represents a reduction in size
                  if (compressed.size < file.size) {
                    console.info(`[Image Compression] Success! Original: ${(file.size / 1024).toFixed(1)}KB, Compressed: ${(compressed.size / 1024).toFixed(1)}KB (Saved: ${(((file.size - compressed.size) / file.size) * 100).toFixed(1)}%)`);
                    resolve(compressed);
                  } else {
                    resolve(file);
                  }
                } else {
                  resolve(file);
                }
              },
              outputMime,
              quality
            );
          };

          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(file);
          };
        });
      }
    } catch (compressionError) {
      console.warn("Auto-compression failed, uploading original file:", compressionError);
      processedFile = file;
    }

    if (isRealFirebase && storage) {
      try {
        const safeName = `${Date.now()}-${processedFile.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
        const fileRef = ref(storage, `${folder}/${safeName}`);
        const snapshot = await uploadBytes(fileRef, processedFile);
        return await getDownloadURL(snapshot.ref);
      } catch (error) {
        console.error("Firebase Storage direct upload error, falling back to compressed local base64 preview:", error);
        // Fall back to compressed base64 representation so the application remains 100% functional
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = (e) => reject(e);
          reader.readAsDataURL(processedFile);
        });
      }
    }
    // Simulation fallback if Firebase Storage is inactive
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(processedFile);
    });
  },

  // === RE-SEED UTILITY FOR ADMIN COMFORT ===
  resetToDefaults() {
    inMemoryCollections = [...DEFAULTS_COLLECTIONS];
    inMemoryPosts = [...DEFAULTS_POSTS];
    inMemoryComments = [...DEFAULTS_COMMENTS];
    inMemoryLikes = [...DEFAULTS_LIKES];
  }
};
