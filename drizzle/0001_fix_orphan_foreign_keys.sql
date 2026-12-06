UPDATE `songs` SET `album_id` = NULL WHERE `album_id` IS NOT NULL AND `album_id` NOT IN (SELECT `id` FROM `albums`);--> statement-breakpoint
UPDATE `albums` SET `artistId` = NULL WHERE `artistId` IS NOT NULL AND `artistId` NOT IN (SELECT `id` FROM `artists`);--> statement-breakpoint
DELETE FROM `songs_to_artists` WHERE `songId` NOT IN (SELECT `id` FROM `songs`) OR `artistId` NOT IN (SELECT `id` FROM `artists`);--> statement-breakpoint
DELETE FROM `songs_to_playlists` WHERE `songId` NOT IN (SELECT `id` FROM `songs`) OR `playlistId` NOT IN (SELECT `id` FROM `playlists`);
