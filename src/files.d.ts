// Image file types
declare module "*.png";
declare module "*.jpg";
declare module "*.jpeg";
declare module "*.gif";
declare module "*.webp";

// Aseprite files
declare module "*.aseprite" {
  const content: string;
  export default content;
}

declare module "*.ase" {
  const content: string;
  export default content;
}

// LDtk level files
declare module "*.ldtk" {
  const content: string;
  export default content;
}

// Audio files
declare module "*.mp3";
declare module "*.ogg";
declare module "*.wav";
