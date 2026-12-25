// Your own image files. See the README in the folder src/art/own.
const itemFiles = import.meta.glob<string>('./own/items/*.{png,webp,svg}', { eager: true, query: '?url', import: 'default' });
const villagerFiles = import.meta.glob<string>('./own/villagers/*.{png,webp,svg}', { eager: true, query: '?url', import: 'default' });

/** The file name is the ID: own/items/parsnip.png is for the item "parsnip". */
const byId = (files: Record<string, string>) => new Map(Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url]));

export const ownItemPictures = byId(itemFiles);
export const ownVillagerPictures = byId(villagerFiles);
