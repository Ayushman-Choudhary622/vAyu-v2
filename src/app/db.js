import Dexie from 'dexie';

export const db = new Dexie('VayuDatabase');

db.version(1).stores({
  chats: 'id, title, createdAt, updatedAt, modelTier',
  messages: 'id, chatId, role, content, timestamp, model, imageAsset, audioAsset, videoAsset, optimizedPrompt',
  settings: 'key, value'
});

// Helper functions for settings
export async function getLocalApiKey(key) {
  if (typeof window === 'undefined') return '';
  const setting = await db.settings.get(key);
  return setting ? setting.value : '';
}

export async function setLocalApiKey(key, value) {
  await db.settings.put({ key, value });
}

export async function deleteLocalApiKey(key) {
  await db.settings.delete(key);
}
