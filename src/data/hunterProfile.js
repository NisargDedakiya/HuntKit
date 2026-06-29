// src/data/hunterProfile.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const PROFILE_KEY = 'bh_hunter_profile';

let cachedProfile = {
  bugcrowdUsername: '',
  hackeroneUsername: '',
  fullName: '',
  email: '',
};

/**
 * Load hunter profile from AsyncStorage and update cache.
 */
export const getHunterProfile = async () => {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_KEY);
    if (raw) {
      cachedProfile = JSON.parse(raw);
    }
  } catch (err) {
    console.error('Error loading hunter profile', err);
  }
  return cachedProfile;
};

/**
 * Save hunter profile to AsyncStorage and update cache.
 */
export const saveHunterProfile = async (profile) => {
  try {
    cachedProfile = {
      bugcrowdUsername: profile?.bugcrowdUsername || '',
      hackeroneUsername: profile?.hackeroneUsername || '',
      fullName: profile?.fullName || '',
      email: profile?.email || '',
    };
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(cachedProfile));
  } catch (err) {
    console.error('Error saving hunter profile', err);
  }
};

/**
 * Generate Bugcrowd custom header.
 * @param {string} programName - Name of the program
 * @param {string} [username] - Optional username override
 */
export const generateBugcrowdHeader = (programName, username) => {
  const u = username || cachedProfile.bugcrowdUsername || 'USERNAME';
  const cleanProg = (programName || 'PROGRAM_NAME').toLowerCase().replace(/\s+/g, '-');
  return `X-Bug-Bounty: researcher=${u}; program=${cleanProg}; platform=bugcrowd`;
};

/**
 * Generate HackerOne custom header.
 * @param {string} programName - Name of the program
 * @param {string} [username] - Optional username override
 */
export const generateHackerOneHeader = (programName, username) => {
  const u = username || cachedProfile.hackeroneUsername || 'USERNAME';
  const cleanProg = (programName || 'PROGRAM_NAME').toLowerCase().replace(/\s+/g, '-');
  return `X-Bug-Bounty: researcher=${u}; program=${cleanProg}; platform=hackerone`;
};

/**
 * Generate curl header flag (-H).
 * @param {string} programName - Name of the program
 * @param {string} platform - Platform (bugcrowd / hackerone / etc.)
 * @param {string} [username] - Optional username override
 */
export const generateCurlFlag = (programName, platform, username) => {
  const platLower = (platform || 'bugcrowd').toLowerCase();
  let defaultUser = cachedProfile.bugcrowdUsername;
  if (platLower === 'hackerone') {
    defaultUser = cachedProfile.hackeroneUsername;
  }
  const u = username || defaultUser || 'USERNAME';
  const cleanProg = (programName || 'PROGRAM_NAME').toLowerCase().replace(/\s+/g, '-');
  return `-H "X-Bug-Bounty: researcher=${u}; program=${cleanProg}; platform=${platLower}"`;
};

/**
 * Generate Burp Suite custom header block.
 * @param {string} programName - Name of the program
 * @param {string} platform - Platform (bugcrowd / hackerone / etc.)
 * @param {string} [username] - Optional username override
 */
export const generateBurpHeader = (programName, platform, username) => {
  const platLower = (platform || 'bugcrowd').toLowerCase();
  let defaultUser = cachedProfile.bugcrowdUsername;
  if (platLower === 'hackerone') {
    defaultUser = cachedProfile.hackeroneUsername;
  }
  const u = username || defaultUser || 'USERNAME';
  const cleanProg = (programName || 'PROGRAM_NAME').toLowerCase().replace(/\s+/g, '-');
  return `X-Bug-Bounty: researcher=${u}; program=${cleanProg}; platform=${platLower}`;
};
