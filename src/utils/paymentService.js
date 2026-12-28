/** Reads the person's credit balance. Buying happens in BuyCreditsModal and on the server. */

import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import { logger } from './logger.js';

const USERS_COLLECTION = 'users';

/**
 * Get user's current gem balance
 * 
 * @param {string} userId - The user's unique ID
 * @returns {Promise<number>} Current gem balance
 */
export const getGemBalance = async (userId) => {
  if (!userId || !db) return 0;

  try {
    const userRef = doc(db, USERS_COLLECTION, userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) return 0;
    
    const userData = userSnap.data();
    return userData.gems ?? userData.credits ?? 0;   // as the server reads it
  } catch (error) {
    logger.error('[paymentService] Error getting gem balance:', error);
    return 0;
  }
};

