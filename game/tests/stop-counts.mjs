// Independent inventory. These are distinct stop poles before returning to
// the first one. A by-request trip can roll past a pole but still needs
// every passenger sign, timetable, accessible approach and return path.
export const posted = {
  '13M': { local: 11, rush: 11, limited: 6, request: 11 },
  '13P': { local: 12, rush: 12, limited: 8, request: 12 },
  '13L': { local: 23, rush: 23, limited: 13, request: 23 },
};
export const services = Object.values(posted).flatMap((row) => Object.values(row));
export const stops = services.reduce((n, count) => n + count, 0);
