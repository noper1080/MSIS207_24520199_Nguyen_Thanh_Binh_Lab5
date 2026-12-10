/** Chat rooms (labels only). Must match the server allow-list in server/lib/rooms.js. */
export const ROOMS = Object.freeze([
  Object.freeze({ id: 'appeal-hub', label: 'Community Appeal Hub' }),
  Object.freeze({ id: 'tactical-room', label: 'Hen Ho Nhung Khong Yeu' }),
]);

export const ROOM_IDS = Object.freeze(ROOMS.map((room) => room.id));

/** @param {string} roomId */
export const roomLabel = (roomId) => ROOMS.find((room) => room.id === roomId)?.label ?? roomId;
