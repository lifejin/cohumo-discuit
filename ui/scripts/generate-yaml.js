import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import YAML from 'yaml';

// Get the root path
const rootPath = path.join(import.meta.dirname, '../../');

// Run the command to get the config
(async () => {
  await exec('./discuit inject-config', { cwd: '../' }, async (error, stdout, stderr) => {
    if (error) {
      const configPath = path.join(rootPath, 'config.yaml');
      const uiConfigPath = path.join(rootPath, 'ui-config.yaml');
      if (!fs.existsSync(configPath)) {
        console.error(`exec error: ${error}`);
        return;
      }

      const configFile = YAML.parse(fs.readFileSync(configPath, 'utf-8'));
      const uiConfig = {
        addr: configFile.addr ?? ':8080',
        siteName: configFile.siteName ?? 'Discuit',
        captchaSiteKey: configFile.captchaSiteKey ?? '',
        emailContact: configFile.emailContact ?? '',
        facebookURL: configFile.facebookURL ?? '',
        twitterURL: configFile.twitterURL ?? '',
        instagramURL: configFile.instagramURL ?? '',
        discordURL: configFile.discordURL ?? '',
        githubURL: configFile.githubURL ?? '',
        substackURL: configFile.substackURL ?? '',
        disableImagePosts: configFile.disableImagePosts ?? false,
        disableForumCreation: configFile.disableForumCreation ?? false,
        forumCreationReqPoints: configFile.forumCreationReqPoints ?? 0,
        defaultFeedSort: configFile.defaultFeedSort ?? 'hot',
        maxImagesPerPost: configFile.maxImagesPerPost ?? 10,
      };

      await fs.writeFile(uiConfigPath, YAML.stringify(uiConfig), (err) => {
        if (err) {
          console.error(err);
        } else {
          console.log('ui-config.yaml has been written from config.yaml');
        }
      });
      return;
    }
    if (stderr) {
      console.error(`stderr: ${stderr}`);
      return;
    }

    // Make ui-config.yaml
    await fs.writeFile(path.join(rootPath, 'ui-config.yaml'), stdout, (err) => {
      if (err) {
        console.error(err);
      } else {
        console.log('ui-config.yaml has been written');
      }
    });
  });
})();
