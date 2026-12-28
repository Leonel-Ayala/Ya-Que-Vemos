interface MinimalFs {
  existsSync(filePath: string): boolean;
  statSync(filePath: string): { size: number };
  readFileSync(filePath: string, encoding: string): string;
}

interface MinimalPath {
  resolve(...segments: string[]): string;
  join(...segments: string[]): string;
}

declare const require: (id: string) => unknown;
declare const __dirname: string;

const fs = require('fs') as MinimalFs;
const path = require('path') as MinimalPath;

const appRoot = path.resolve(__dirname, '../../..');
const appJsonPath = path.join(appRoot, 'app.json');

interface AppJsonConfig {
  expo: {
    name: string;
    version: string;
    icon: string;
    splash: {
      image: string;
      resizeMode: string;
      backgroundColor: string;
    };
    android: {
      permissions: string[];
      adaptiveIcon: {
        backgroundColor: string;
        foregroundImage: string;
        backgroundImage: string;
        monochromeImage: string;
      };
    };
    web: {
      favicon: string;
    };
  };
}

describe('brandAssets (PBI-10)', () => {
  const config = JSON.parse(fs.readFileSync(appJsonPath, 'utf8')) as AppJsonConfig;

  it('keeps the official brand name and Ocean Blue theme invariants', () => {
    expect(config.expo.name).toBe('Ya, ¿Qué Vemos?');
    expect(config.expo.splash.backgroundColor).toBe('#026897');
    expect(config.expo.android.adaptiveIcon.backgroundColor).toBe('#026897');
    expect(config.expo.android.permissions).toEqual([]);
  });

  it('declares all required native brand image assets and every file exists and is non-empty', () => {
    const relativePaths = [
      config.expo.icon,
      config.expo.splash.image,
      config.expo.android.adaptiveIcon.foregroundImage,
      config.expo.android.adaptiveIcon.backgroundImage,
      config.expo.android.adaptiveIcon.monochromeImage,
      config.expo.web.favicon,
    ];

    for (const relPath of relativePaths) {
      const absPath = path.join(appRoot, relPath);
      expect(fs.existsSync(absPath)).toBe(true);
      expect(fs.statSync(absPath).size).toBeGreaterThan(0);
    }
  });
});
