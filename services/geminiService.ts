import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

interface BoundingBox {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    count: number;
}

const sliceImage = (imageData: ImageData): string[] => {
  const { width, height, data } = imageData;
  // Use a typed array for labels: -1 = unvisited/background, 0+ = label ID
  const labels = new Int32Array(width * height).fill(-1);
  const segments: string[] = [];

  const getIdx = (x: number, y: number) => (y * width + x) * 4;

  // --- 1. Dynamic Background Detection & Removal ---
  const corners = [
    { x: 0, y: 0 },
    { x: width - 1, y: 0 },
    { x: 0, y: height - 1 },
    { x: width - 1, y: height - 1 }
  ];

  let bgR = 255, bgG = 255, bgB = 255;
  // Sample top-left for base comparison
  const topLeftIdx = getIdx(0, 0);
  bgR = data[topLeftIdx];
  bgG = data[topLeftIdx + 1];
  bgB = data[topLeftIdx + 2];

  const isSimilarToBg = (r: number, g: number, b: number) => {
      const threshold = 40; // Slightly looser to catch compression artifacts
      return Math.abs(r - bgR) < threshold && 
             Math.abs(g - bgG) < threshold && 
             Math.abs(b - bgB) < threshold;
  };

  // Pre-pass: Mark background pixels in the data as transparent and label them
  for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const r = data[i];
          const g = data[i+1];
          const b = data[i+2];
          const a = data[i+3];

          // If transparent or matches background color
          if (a < 50 || isSimilarToBg(r, g, b)) {
              data[i+3] = 0; // Make transparent
              labels[y * width + x] = -2; // Mark as background
          }
      }
  }

  // --- 2. Connected Component Labeling (BFS) ---
  const blobs: BoundingBox[] = [];
  let currentLabel = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const labelIdx = y * width + x;
      
      // If it's not background (-2) and not visited (-1)
      if (labels[labelIdx] === -1) {
        // Start new blob
        const blob: BoundingBox = { minX: x, maxX: x, minY: y, maxY: y, count: 0 };
        const stack = [{x, y}];
        labels[labelIdx] = currentLabel;
        blob.count++;

        while (stack.length > 0) {
          const p = stack.pop()!;
          
          if (p.x < blob.minX) blob.minX = p.x;
          if (p.x > blob.maxX) blob.maxX = p.x;
          if (p.y < blob.minY) blob.minY = p.y;
          if (p.y > blob.maxY) blob.maxY = p.y;

          const neighbors = [
            {x: p.x + 1, y: p.y},
            {x: p.x - 1, y: p.y},
            {x: p.x, y: p.y + 1},
            {x: p.x, y: p.y - 1}
          ];

          for (const n of neighbors) {
            if (n.x >= 0 && n.x < width && n.y >= 0 && n.y < height) {
              const nLabelIdx = n.y * width + n.x;
              if (labels[nLabelIdx] === -1) {
                 labels[nLabelIdx] = currentLabel;
                 blob.count++;
                 stack.push(n);
              }
            }
          }
        }
        
        blobs.push(blob);
        currentLabel++;
      }
    }
  }

  // --- 3. Filter Noise ---
  // Ignore tiny speckles
  let validBlobs = blobs.filter(b => b.count > 150 && (b.maxX - b.minX) > 10 && (b.maxY - b.minY) > 10);

  // --- 4. Merge Close Blobs ---
  // If two objects are very close, they are likely parts of the same object (e.g. disconnected hand)
  const MERGE_DISTANCE = 25; 
  let merged = true;
  
  while (merged) {
      merged = false;
      for (let i = 0; i < validBlobs.length; i++) {
          for (let j = i + 1; j < validBlobs.length; j++) {
              const a = validBlobs[i];
              const b = validBlobs[j];

              const xOverlap = (a.minX - MERGE_DISTANCE) < b.maxX && (a.maxX + MERGE_DISTANCE) > b.minX;
              const yOverlap = (a.minY - MERGE_DISTANCE) < b.maxY && (a.maxY + MERGE_DISTANCE) > b.minY;

              if (xOverlap && yOverlap) {
                  // Merge B into A
                  a.minX = Math.min(a.minX, b.minX);
                  a.maxX = Math.max(a.maxX, b.maxX);
                  a.minY = Math.min(a.minY, b.minY);
                  a.maxY = Math.max(a.maxY, b.maxY);
                  a.count += b.count;
                  
                  // Remove B
                  validBlobs.splice(j, 1);
                  merged = true;
                  break; // Restart loop to be safe
              }
          }
          if (merged) break;
      }
  }

  // --- 5. Extract Final Sprites ---
  for (const blob of validBlobs) {
      const segmentWidth = blob.maxX - blob.minX + 1;
      const segmentHeight = blob.maxY - blob.minY + 1;
      
      const canvas = document.createElement('canvas');
      canvas.width = segmentWidth;
      canvas.height = segmentHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
          // We copy the rectangular region from the processed data (where BG is transparent)
          // This ensures any internal gaps are preserved as transparent
          const segmentData = ctx.createImageData(segmentWidth, segmentHeight);
          
          for (let sy = 0; sy < segmentHeight; sy++) {
            for (let sx = 0; sx < segmentWidth; sx++) {
                const srcX = blob.minX + sx;
                const srcY = blob.minY + sy;
                const srcIdx = (srcY * width + srcX) * 4;
                const destIdx = (sy * segmentWidth + sx) * 4;

                segmentData.data[destIdx] = data[srcIdx];
                segmentData.data[destIdx + 1] = data[srcIdx + 1];
                segmentData.data[destIdx + 2] = data[srcIdx + 2];
                segmentData.data[destIdx + 3] = data[srcIdx + 3];
            }
          }
          ctx.putImageData(segmentData, 0, 0);
          segments.push(canvas.toDataURL());
      }
  }
  
  return segments;
};

const processSpriteSheet = async (base64: string): Promise<string[]> => {
    try {
        const img = await loadImage(base64);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return [base64];

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        const sprites = sliceImage(imageData);
        
        return sprites.length > 0 ? sprites : [];
    } catch (e) {
        console.error("Sprite processing failed", e);
        // Fallback: Return original if processing fails
        return [base64];
    }
};

export const generatePixelArt = async (base64Image: string): Promise<string[]> => {
  try {
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: 'image/jpeg', 
            },
          },
          {
            text: `Identify the main object(s) in the image. Create a 16-bit PIXEL ART sprite for each object.
            
CRITICAL RULES:
1. QUANTITY: If there is 1 object in the original, generate exactly 1 sprite. If there are 2, generate 2. DO NOT GENERATE VARIATIONS. DO NOT GENERATE A GRID.
2. BACKGROUND: Use a SOLID, CONTRASTING color (like pure white #FFFFFF) or Transparent.
3. SPACING: Keep objects well separated.
4. STYLE: Classic SNES/GBA pixel art. Bold outlines. No dithering.
5. ISOLATION: The generated image should look like a sprite sheet.

Return the single image containing the isolated sprite(s).`,
          },
        ],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const rawBase64 = `data:image/png;base64,${part.inlineData.data}`;
        const processed = await processSpriteSheet(rawBase64);
        
        if (processed.length > 0) return processed;
        return [rawBase64];
      }
    }

    throw new Error("No image generated.");

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};