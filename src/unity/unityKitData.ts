import balanceJson from '../data/balance.json';
import projectVersionTxt from '../../unity/ProjectSettings/ProjectVersion.txt?raw';
import projectSettingsAsset from '../../unity/ProjectSettings/ProjectSettings.asset?raw';
import editorBuildSettingsAsset from '../../unity/ProjectSettings/EditorBuildSettings.asset?raw';
import packagesManifestJson from '../../unity/Packages/manifest.json?raw';
import mainSceneUnity from '../../unity/Assets/Scenes/Main.unity?raw';

import gameBootstrapCs from '../../unity/Assets/Scripts/Core/GameBootstrap.cs?raw';
import offlineSaveSystemCs from '../../unity/Assets/Scripts/Core/OfflineSaveSystem.cs?raw';
import balanceDataCs from '../../unity/Assets/Scripts/Data/BalanceData.cs?raw';
import swipeCastControllerCs from '../../unity/Assets/Scripts/Gameplay/SwipeCastController.cs?raw';
import reelTensionControllerCs from '../../unity/Assets/Scripts/Gameplay/ReelTensionController.cs?raw';
import riverSceneRendererCs from '../../unity/Assets/Scripts/Gameplay/RiverSceneRenderer.cs?raw';
import proceduralSfxCs from '../../unity/Assets/Scripts/Audio/ProceduralSfx.cs?raw';
import adMobConsentServiceCs from '../../unity/Assets/Scripts/Monetization/AdMobConsentService.cs?raw';
import magnetFisherUiCs from '../../unity/Assets/Scripts/UI/MagnetFisherUI.cs?raw';
import { buildZipArchive, type ZipFileEntry } from './zipBuilder';

export interface UnityScriptEntry {
  filename: string;
  folder: string;
  summary: string;
  code: string;
}

export const UNITY_SCRIPTS: UnityScriptEntry[] = [
  {
    filename: 'GameBootstrap.cs',
    folder: 'Assets/Scripts/Core',
    summary: 'Auto-initializes camera, EventSystem, audio, river visuals, UI, and 60fps Android frame pacing on Play.',
    code: gameBootstrapCs,
  },
  {
    filename: 'BalanceData.cs',
    folder: 'Assets/Scripts/Data',
    summary: 'Serializable data models matching Resources/Data/balance.json (3 rivers, 40 items, upgrade curves, ad policy).',
    code: balanceDataCs,
  },
  {
    filename: 'SwipeCastController.cs',
    folder: 'Assets/Scripts/Gameplay',
    summary: 'One-hand portrait touch input for swipe-to-cast trajectory, UI raycast guard, and hold-to-reel detection.',
    code: swipeCastControllerCs,
  },
  {
    filename: 'ReelTensionController.cs',
    folder: 'Assets/Scripts/Gameplay',
    summary: 'Frame-rate-independent line tension physics, struggle tugs, safe-zone reeling, snap detection, and Mystery Crate rolls.',
    code: reelTensionControllerCs,
  },
  {
    filename: 'RiverSceneRenderer.cs',
    folder: 'Assets/Scripts/Gameplay',
    summary: 'Runtime 2D Unity sprites for Willow Creek, dock, fisher, tension-reactive LineRenderer rope, and horseshoe magnet.',
    code: riverSceneRendererCs,
  },
  {
    filename: 'MagnetFisherUI.cs',
    folder: 'Assets/Scripts/UI',
    summary: 'Builds portrait 1080x1920 Canvas UI: Consent Gate, Title, 20s Tutorial, Tension Gauge, Modals, Upgrades, Book, Daily.',
    code: magnetFisherUiCs,
  },
  {
    filename: 'ProceduralSfx.cs',
    folder: 'Assets/Scripts/Audio',
    summary: 'Zero-asset runtime PCM audio synthesizer for cast, splash, clink, tension reel ticks, coin, catch, and snap.',
    code: proceduralSfxCs,
  },
  {
    filename: 'OfflineSaveSystem.cs',
    folder: 'Assets/Scripts/Core',
    summary: 'Offline-first atomic JSON save in Application.persistentDataPath with Daily Streak, Mission rollover, and Day 1/7 flags.',
    code: offlineSaveSystemCs,
  },
  {
    filename: 'AdMobConsentService.cs',
    folder: 'Assets/Scripts/Monetization',
    summary: 'AdMob UMP child-friendly consent, Rewarded Ads (2x sale / retry catch), and 5-minute Interstitial grace guard.',
    code: adMobConsentServiceCs,
  },
];

export const BALANCE_JSON_TEXT = JSON.stringify(balanceJson, null, 2);

export const GOOGLE_PLAY_LISTING = {
  title: 'Magnet Fisher: River Treasure',
  shortDescription: 'Swipe to cast, balance line tension, and reel up sunken river treasures offline!',
  fullDescription: `Grab your neodymium magnet and head down to Willow Creek! Magnet Fisher is a relaxing, one-handed fishing adventure built for quick sessions anywhere—no internet connection required.

HOW TO PLAY
• Swipe up to cast your magnet into sparkling river currents.
• Hold anywhere to reel in hooked treasures while watching the tension gauge.
• Ease off when the line heats up so heavy finds don't snap away!

FEATURES
• 100% Offline Play: Your catches, upgrades, and collection book are saved right on your device.
• Upgrade Your Gear: Strengthen your Magnet capacity, lengthen your Kevlar Rope, and speed up your Crank Reel.
• Mystery Crates & Collection Book: Track rare finds, unlock bonus crates, and complete daily missions.
• Family-Friendly & Child-Safe: Cheerful storybook art, playful sound effects, and privacy-respecting ad controls.`,
  category: 'Casual / Arcade',
  contentRating: 'Everyone (IARC 3+)',
};

export const PRIVACY_POLICY_TEXT = `PRIVACY POLICY FOR MAGNET FISHER
Effective Date: December 11, 2026

1. Overview
Magnet Fisher is a family-friendly, offline-first casual mobile game. We respect the privacy of all players, including children and families.

2. Data Stored on Your Device
Game progress (coins, upgrades, discovered Collection Book items, daily streak, and gameplay metrics such as catches and session counts) is stored locally on your device. This data is never uploaded to our own servers and can be erased anytime from Settings or by uninstalling the app.

3. Advertising & User Consent (Google AdMob)
Magnet Fisher uses Google AdMob to display optional Rewarded Video Ads (chosen by you to double a coin sale or retry a snapped line) and occasional Interstitial Ads after an initial 5-minute grace period.
• Before ads are requested, a Consent Prompt lets you choose Family-Safe Non-Personalized Ads (default) or manage preferences via Google's User Messaging Platform (UMP).
• When Non-Personalized Ads or child-directed settings are active, AdMob does not build behavioral advertising profiles.

4. Children's Privacy (COPPA / GDPR-K)
We do not knowingly collect names, emails, location data, photos, or personal identifiers from any user or child under 13.

5. Contact
Questions about this Privacy Policy? Contact: support@magnetfisher-game.example`;

export const ANDROID_BUILD_STEPS = [
  {
    step: '1. Download & Open the Turnkey Unity Project',
    detail:
      'Click "Download Unity Project (.zip)" in the Unity C# tab, unzip it, open Unity Hub → Add → Add project from disk, and open with Unity 2022.3 LTS (or Unity 6). Press Play in Assets/Scenes/Main.unity—everything auto-initializes!',
  },
  {
    step: '2. Test Immediately on Your Android Phone (USB Build & Run)',
    detail:
      'Enable Developer Options & USB Debugging on your phone, connect via USB, open File → Build Settings → Android → Switch Platform, select your phone under Run Device, and click Build And Run to install the APK directly.',
  },
  {
    step: '3. Pre-Configured Portrait & Low-End Settings',
    detail:
      'ProjectSettings.asset is already set for Portrait orientation, IL2CPP, ARMv7 + ARM64, Android 7.0 (API 24) min SDK, and Target API 34+.',
  },
  {
    step: '4. Add Google Mobile Ads (AdMob + UMP)',
    detail:
      'Import the official Google Mobile Ads Unity Plugin (.unitypackage), add your AdMob App ID in Assets → Google Mobile Ads → Settings, and wire your Rewarded/Interstitial Unit IDs in AdMobConsentService.cs.',
  },
  {
    step: '5. Create Signing Keystore & Build AAB',
    detail:
      'Player Settings → Publishing Settings → Keystore Manager → Create New Keystore (back up the .keystore file and passwords safely!). In Build Settings, check "Build App Bundle (Google Play)" and click Build.',
  },
  {
    step: '6. Upload to Google Play Console',
    detail:
      'Upload the generated .aab in Internal Testing first, add the 512×512 App Icon, paste the Store Description and Privacy Policy URL, complete the Data Safety & Families / Content Rating questionnaires, and roll out!',
  },
];

export async function createUnityProjectZipBlob(iconUrl: string): Promise<Blob> {
  const entries: ZipFileEntry[] = [
    { path: 'MagnetFisherUnity/ProjectSettings/ProjectVersion.txt', data: projectVersionTxt },
    { path: 'MagnetFisherUnity/ProjectSettings/ProjectSettings.asset', data: projectSettingsAsset },
    { path: 'MagnetFisherUnity/ProjectSettings/EditorBuildSettings.asset', data: editorBuildSettingsAsset },
    { path: 'MagnetFisherUnity/Packages/manifest.json', data: packagesManifestJson },
    { path: 'MagnetFisherUnity/Assets/Scenes/Main.unity', data: mainSceneUnity },
    { path: 'MagnetFisherUnity/Assets/Resources/Data/balance.json', data: BALANCE_JSON_TEXT },
    ...UNITY_SCRIPTS.map((s) => ({
      path: `MagnetFisherUnity/${s.folder}/${s.filename}`,
      data: s.code,
    })),
    {
      path: 'MagnetFisherUnity/GOOGLE_PLAY_LISTING.txt',
      data: `${GOOGLE_PLAY_LISTING.title}\n\nShort Description:\n${GOOGLE_PLAY_LISTING.shortDescription}\n\nFull Description:\n${GOOGLE_PLAY_LISTING.fullDescription}\n`,
    },
    { path: 'MagnetFisherUnity/PRIVACY_POLICY.txt', data: PRIVACY_POLICY_TEXT },
    {
      path: 'MagnetFisherUnity/README_UNITY_ANDROID.txt',
      data: ANDROID_BUILD_STEPS.map((s) => `${s.step}\n${s.detail}\n`).join('\n'),
    },
  ];

  try {
    const res = await fetch(iconUrl);
    if (res.ok) {
      const buf = new Uint8Array(await res.arrayBuffer());
      entries.push({ path: 'MagnetFisherUnity/Assets/Icons/magnet_fisher_icon.jpg', data: buf });
    }
  } catch {
    // Optional icon fetch fallback
  }

  const zipBytes = buildZipArchive(entries);
  return new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
}
