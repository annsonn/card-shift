import { GoogleGenAI } from '@google/genai';
import { Card, StyleMode } from '../types';

// CONFIG
const ASPECT_RATIO = '3:4'; // Portrait card
const GENERATION_MODEL = 'gemini-2.5-flash-image';
const ANALYZER_MODEL_NAME = 'gemini-3-flash-preview';

// PROMPT CONSTANTS
const EDIT_LOCK_PREFIX = `
This is an image edit/recreation task.
Preserve the original framing, pose, camera angle, perspective, lighting, and composition exactly.
Do NOT recompose the scene. Do NOT redraw the entire image. Only change the specified regions.
`.trim();

const GENERATION_PREFIX = `
This is a card generation task based on a reference description.
Create a high-fidelity trading card layer matching the style and layout described.
`.trim();

const CARD_LOCK_RULES = `
Card structure is mandatory:
- Keep portrait orientation (taller than wide). No landscape.
- Keep visible card border/frame and all layout zones.
- Keep rarity icons, symbols, and overall card design unchanged.
- No cropping beyond the card edges. No poster/wallpaper/full-bleed.
`.trim();

const NEGATIVE_CARD_SAFETY = `
landscape orientation, horizontal card, widescreen, 16:9,
poster, wallpaper, banner, panoramic,
full-bleed art without borders, missing frame,
cropped edges, cropped border, border missing, frame missing,
rotated card, tilted card, angled card,
new composition, new pose, new camera angle,
changing layout, changing fonts, changing text box positions,
watermark, signature, logo
`.trim();

const NEGATIVE_UI_SAFETY = `
gold frame, golden border, treasure rare, championship card, winner card,
alternate art frame, redesigned frame, custom frame,
3d render, metallic texture, shiny foil over text,
missing numbers, missing power value, missing cost value, empty text box,
gibberish text, blurry text
`.trim();

const NEGATIVE_CHARACTER_SAFETY = `
wrong pose, different pose, different angle, different camera view,
zoomed out, zoomed in, full body if close up, close up if full body,
facing away, back turned, profile view if front view,
background elements, scenery, props, furniture, buildings,
card frame, border, ui, stats, text, numbers,
distorted face, bad hands, extra fingers, missing limbs, mutated,
chibi, low quality, sketch, unfinished
`.trim();

// TYPES
interface AnalysisResult {
  poseDescription: string;
  cameraAngle: string;
  characterScale: string; // e.g. "Full body", "Bust", "Close up"
  uiDetails: {
    frameColor: string;
    costValue: string;
    powerValue: string;
    attribute: string; // e.g. "Strike", "Special"
    nameplateStyle: string;
    textBoxLocation: string;
  };
  backgroundDescription: string;
  lightingDescription: string;
}

const DEFAULT_ANALYSIS: AnalysisResult = {
  poseDescription: 'Dynamic action pose matching input',
  cameraAngle: 'Match input camera angle',
  characterScale: 'Match input scale',
  uiDetails: {
    frameColor: 'Red',
    costValue: 'Match Input',
    powerValue: 'Match Input',
    attribute: 'Match Input',
    nameplateStyle: 'Standard',
    textBoxLocation: 'Bottom'
  },
  backgroundDescription: 'Background matching input',
  lightingDescription: 'Lighting matching input'
};

// ------------------------------------------------------------------
// HELPERS
// ------------------------------------------------------------------

const getGeminiClient = () => {
  const apiKey = process.env.API_KEY || '';
  if (!apiKey) console.warn('API_KEY is missing. AI calls will fail.');
  return new GoogleGenAI({ apiKey });
};

// Helper to convert base64 to Blob
const base64ToBlob = (base64: string, mimeType: string) => {
  const byteCharacters = atob(base64);
  const byteArrays = [];
  for (let offset = 0; offset < byteCharacters.length; offset += 512) {
    const slice = byteCharacters.slice(offset, offset + 512);
    const byteNumbers = new Array(slice.length);
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    byteArrays.push(byteArray);
  }
  return new Blob(byteArrays, { type: mimeType });
};

// Robust Blob -> inlineData (base64) using FileReader
const blobToInlineData = (blob: Blob): Promise<{ mimeType: string; data: string }> => {
  return new Promise((resolve, reject) => {
    if (blob.size === 0) {
        reject(new Error("Empty blob provided"));
        return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64data = reader.result as string;
      // remove data:image/png;base64, prefix
      const base64Content = base64data.split(',')[1];
      resolve({
        mimeType: blob.type || 'image/png',
        data: base64Content,
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

const styleBlockForMode = (styleMode: StyleMode) => {
  if (styleMode === 'manga_ink_anime_color') {
    return `
Hybrid manga-anime style:
- bold manga-style black ink line art (sharp outlines, high contrast)
- anime-style cel coloring with flat fills
- minimal gradients, no painterly shading
- hard-edged shadows or screentone logic
Match the input card’s rendering style and finish.
`.trim();
  }
  if (styleMode === 'monochrome_manga') {
    return `
Manga monochrome style:
- primarily black, white, and gray tones
- bold ink linework, high contrast shadows
- screentones / hatching, minimal soft gradients
Match the input card’s linework and lighting.
`.trim();
  }
  return `
Match the input card’s existing art style exactly.
Do not change the rendering style, finish, or texture beyond the required edits.
`.trim();
};

// ------------------------------------------------------------------
// STEP A: ANALYZE (Gemini 3 Flash)
// ------------------------------------------------------------------

const analyzeCard = async (
  inputCardImage: Blob | null | undefined,
  card: Card,
  targetChar: string,
  styleMode: StyleMode
): Promise<AnalysisResult> => {
  const ai = getGeminiClient();
  
  const prompt = `
You are analyzing a trading card image to help with a character swap.
Card Name: ${card.name}
Card ID: ${card.id}
Image URL: ${card.imageUrl}
Target replacement character: "${targetChar}"

Return JSON ONLY with:
{
  "poseDescription": "string",
  "cameraAngle": "string",
  "characterScale": "string",
  "uiDetails": {
    "frameColor": "string",
    "costValue": "string",
    "powerValue": "string",
    "attribute": "string",
    "nameplateStyle": "string",
    "textBoxLocation": "string"
  },
  "backgroundDescription": "string",
  "lightingDescription": "string"
}

Rules:
- If an image is provided, base your answer on it.
- If no image is provided, use the URL or your knowledge of the Card ID to describe it.
- Look closely at the top left for COST.
- Look closely at the bottom right or center right for POWER (e.g. 5000, 6000).
- Look for the Attribute icon (Strike/Slash/Special) usually near the name or power.
`.trim();

  try {
    const contents: any[] = [{ role: 'user', parts: [{ text: prompt }] }];
    
    // Only attach image if valid
    if (inputCardImage && inputCardImage.size > 0) {
        try {
            const inline = await blobToInlineData(inputCardImage);
            contents[0].parts.push({ inlineData: inline });
        } catch (e) {
            console.warn("Failed to convert analysis blob to inline data", e);
        }
    }

    const response = await ai.models.generateContent({
      model: ANALYZER_MODEL_NAME,
      contents: contents,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '{}';
    const parsed = JSON.parse(text);

    // Robust merge with defaults to ensure all properties exist
    return {
        poseDescription: parsed.poseDescription || DEFAULT_ANALYSIS.poseDescription,
        cameraAngle: parsed.cameraAngle || DEFAULT_ANALYSIS.cameraAngle,
        characterScale: parsed.characterScale || DEFAULT_ANALYSIS.characterScale,
        uiDetails: {
            frameColor: parsed.uiDetails?.frameColor || card.colors[0] || DEFAULT_ANALYSIS.uiDetails.frameColor,
            costValue: parsed.uiDetails?.costValue || DEFAULT_ANALYSIS.uiDetails.costValue,
            powerValue: parsed.uiDetails?.powerValue || DEFAULT_ANALYSIS.uiDetails.powerValue,
            attribute: parsed.uiDetails?.attribute || DEFAULT_ANALYSIS.uiDetails.attribute,
            nameplateStyle: parsed.uiDetails?.nameplateStyle || DEFAULT_ANALYSIS.uiDetails.nameplateStyle,
            textBoxLocation: parsed.uiDetails?.textBoxLocation || DEFAULT_ANALYSIS.uiDetails.textBoxLocation,
        },
        backgroundDescription: parsed.backgroundDescription || DEFAULT_ANALYSIS.backgroundDescription,
        lightingDescription: parsed.lightingDescription || DEFAULT_ANALYSIS.lightingDescription,
    };

  } catch (e) {
    console.error('Analysis failed:', e);
    // Fallback with correct card color
    return {
        ...DEFAULT_ANALYSIS,
        uiDetails: {
            ...DEFAULT_ANALYSIS.uiDetails,
            frameColor: card.colors[0] || 'Red'
        }
    };
  }
};

// ------------------------------------------------------------------
// STEP B: GENERATE LAYERS (Gemini 2.5 Flash Image)
// ------------------------------------------------------------------

const generateImage = async (
  prompt: string,
  styleMode: StyleMode,
  inputImage?: Blob | null,
  customNegativePrompt: string = ''
): Promise<Blob | null> => {
  const ai = getGeminiClient();

  const stylePrompt = styleBlockForMode(styleMode);
  
  // Use correct prefix depending on whether we have an image to edit or are generating from scratch
  const prefix = (inputImage && inputImage.size > 0) ? EDIT_LOCK_PREFIX : GENERATION_PREFIX;

  const fullPrompt = `
${prefix}
${CARD_LOCK_RULES}

Style rules:
${stylePrompt}

Negative constraints:
${NEGATIVE_CARD_SAFETY}
${customNegativePrompt}

Task:
${prompt}
`.trim();

  try {
    const parts: any[] = [{ text: fullPrompt }];
    
    if (inputImage && inputImage.size > 0) {
       try {
          const inline = await blobToInlineData(inputImage);
          parts.push({ inlineData: inline });
       } catch (err) {
          console.warn("Failed to process input image for generation, proceeding with text only.", err);
       }
    }

    const response = await ai.models.generateContent({
      model: GENERATION_MODEL,
      contents: [{ role: 'user', parts }],
      config: {
        imageConfig: {
          aspectRatio: ASPECT_RATIO,
        },
      },
    });

    for (const candidate of response.candidates || []) {
      for (const part of candidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
          return base64ToBlob(part.inlineData.data, part.inlineData.mimeType);
        }
      }
    }
    return null;
  } catch (e) {
    console.error('Image generation failed:', e);
    return null;
  }
};

// ------------------------------------------------------------------
// STEP C: POST-PROCESSING
// ------------------------------------------------------------------

const processMagentaChromaToTransparent = (blob: Blob): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // Blob URLs are generally fine, but safe to keep
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      const TARGET_R = 255;
      const TARGET_G = 0;
      const TARGET_B = 255;
      
      // Threshold for chroma key.
      // JPEG compression can cause significant artifacting around edges.
      // 100 is generous but safe for Magenta vs standard colors.
      const THRESHOLD = 160; 

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // Calculate Euclidean distance from Magenta
        const dist = Math.sqrt(
          (r - TARGET_R) ** 2 +
          (g - TARGET_G) ** 2 +
          (b - TARGET_B) ** 2
        );

        if (dist < THRESHOLD) {
          data[i + 3] = 0;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error("Canvas to Blob failed"));
      }, 'image/png');
    };
    img.onerror = () => reject(new Error("Failed to load image for processing"));
    img.src = URL.createObjectURL(blob);
  });
};

const processCharacterLayer = (blob: Blob): Promise<Blob> => processMagentaChromaToTransparent(blob);
const processUiLayer = (blob: Blob): Promise<Blob> => processMagentaChromaToTransparent(blob);

// ------------------------------------------------------------------
// MAIN
// ------------------------------------------------------------------

export const generateLayersAndSwap = async ({
  inputCardImage,
  cardMeta,
  targetCharacter,
  targetSeries,
  styleMode,
  options,
}: {
  inputCardImage?: Blob | null; // Optional
  cardMeta: Card;
  targetCharacter: string;
  targetSeries?: string;
  styleMode: StyleMode;
  options?: { accentColor?: string };
}) => {
  // 1) Analyze
  const analysis = await analyzeCard(inputCardImage, cardMeta, targetCharacter, styleMode);
  console.log('Analysis Result:', analysis);

  // 2) Updated prompts
  
  const referenceContext = (inputCardImage && inputCardImage.size > 0) 
    ? "from the input card" 
    : `based on the style of "${cardMeta.name}" (${cardMeta.id})`;

  // Determine card color identity for stricter UI generation
  const mainColor = cardMeta.colors[0] || 'Red';
  const colorIdentity = cardMeta.colors.join('/');

  const bgPrompt = `
Create the BACKGROUND layer ${referenceContext}.

Rules:
- Remove the foreground character completely and reconstruct what is behind them (inpainting/generation).
- Remove all card UI elements (frame, borders, text, icons). Background art only.
- Preserve the original background art style and lighting exactly.
- Output a clean background-only image at the same resolution.
`.trim();

  // Updated Character Prompt with strict constraints
  const charPrompt = `
Create the CHARACTER layer ${referenceContext} by replacing the card’s character with:
"${targetCharacter}"${targetSeries ? ` from "${targetSeries}"` : ''}.

STRICT GEOMETRY LOCK:
The new character MUST perfectly align with the original character's bounding box and silhouette.
- POSE: ${analysis.poseDescription}. Replicate the exact gesture, limb positions, and head tilt.
- CAMERA: ${analysis.cameraAngle}. Keep the same perspective (worm's eye, bird's eye, eye level).
- FRAMING: ${analysis.characterScale}. Do NOT zoom in or out. If the original is a bust, generate a bust. If full body, generate full body.

VISUAL STYLE:
- Preserve the rendering style, shading, and lighting direction of the original card.
- High fidelity, detailed anime/manga art.

OUTPUT FORMAT:
- Subject: Character ONLY.
- Background: SOLID MAGENTA (#FF00FF) strictly.
- NO UI, NO BORDERS, NO TEXT.
`.trim();

  // Strict UI Prompt to prevent hallucinations
  const uiPrompt = `
Create the UI/FRAME layer ${referenceContext}.
This is a ${colorIdentity} card. The frame MUST be ${mainColor}.

Required Elements to Reconstruct (High Fidelity):
- Card Border/Frame (Standard One Piece TCG layout).
- Cost Value (Top Left): ${analysis.uiDetails.costValue || 'Match Input'}.
- Power Value (Right side/Bottom right): ${analysis.uiDetails.powerValue || 'Match Input'}.
- Attribute Icon (Slash/Strike/Special/etc): ${analysis.uiDetails.attribute || 'Match Input'}.
- Counter value (if present on left).
- Life value (if Leader, bottom right).
- Text Box & Effect Text.
- Rarity Icon (Bottom right).

Masking Rules:
- The illustration window area (where character/background art shows) must be SOLID MAGENTA (#FF00FF).
- Everything outside the rounded card corners must be SOLID MAGENTA (#FF00FF).
- Do NOT move, resize, or redesign any UI elements. Preserve geometry 1:1.

Text replacement:
- Replace ONLY the character name text on the nameplate with "${targetCharacter}".
- Keep the original font style, size, placement, and orientation identical.
- Do not change stats/rules text unless it contains the original character name.
`.trim();

  // 3) Execute
  const [bgBlobRaw, charBlobRaw, uiBlobRaw] = await Promise.all([
    generateImage(bgPrompt, styleMode, inputCardImage),
    generateImage(charPrompt, styleMode, inputCardImage, NEGATIVE_CHARACTER_SAFETY), // Pass strict negative prompt for Character
    generateImage(uiPrompt, 'original', inputCardImage, NEGATIVE_UI_SAFETY), // Pass strict negative prompt for UI
  ]);

  if (!bgBlobRaw || !charBlobRaw || !uiBlobRaw) {
    throw new Error('One or more layers failed to generate. The AI might have refused the request or encountered an error.');
  }

  // 4) Process
  const [characterPng, uiPng] = await Promise.all([
    processCharacterLayer(charBlobRaw),
    processUiLayer(uiBlobRaw),
  ]);

  return {
    uiPng,
    characterPng,
    backgroundPng: bgBlobRaw,
  };
};
