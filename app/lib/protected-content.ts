//
//  iamngoni.dev
//  protected-content.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Opens a text that is only published in its encrypted form (PBKDF2 and AES-GCM). It runs in the
 * reader's browser: neither the word nor the text ever reaches the server.
 */
export interface ProtectedContent {
  kdf: string;
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

function bytesFromBase64(value: string) {
  const binary = globalThis.atob(value);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

export async function decryptProtectedContent(
  payload: ProtectedContent,
  password: string,
) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("This browser cannot unlock protected posts.");
  }

  const encodedPassword = new TextEncoder().encode(password);
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    "raw",
    encodedPassword,
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await globalThis.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: bytesFromBase64(payload.salt),
      iterations: payload.iterations,
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  const encrypted = bytesFromBase64(payload.ciphertext);
  const decrypted = await globalThis.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: bytesFromBase64(payload.iv),
    },
    key,
    encrypted,
  );

  return new TextDecoder().decode(decrypted);
}

/** Whether opening failed because of the word, and not because this browser cannot do it. */
export const isWrongWord = (error: unknown) => error instanceof DOMException && error.name === "OperationError";
