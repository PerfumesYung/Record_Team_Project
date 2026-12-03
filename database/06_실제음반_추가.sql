-- 낙원레코드 추가 음반 18장. 가격과 재고는 시연용입니다.
-- 기존 음반과 주문은 변경하지 않으며, 동일한 제목·아티스트·매체가 있으면 추가하지 않습니다.
USE nakwon_records;
SET NAMES utf8mb4;
CREATE TEMPORARY TABLE tmp_extra_albums (title VARCHAR(120), artist VARCHAR(100), genre VARCHAR(50), format VARCHAR(2), price INT UNSIGNED, stock INT UNSIGNED, image_url VARCHAR(2048), enabled TINYINT UNSIGNED, reason VARCHAR(160));
INSERT INTO tmp_extra_albums (title, artist, genre, format, price, stock, image_url, enabled, reason) VALUES
('FOR YOU', 'Tatsuro Yamashita', 'J-Pop / City Pop', 'CD', 22000, 5, '/images/albums/extra_01.webp', 1, 'City Pop 스타일을 듣고 싶을 때 추천합니다.'),
('SUNSHOWER', 'Taeko Onuki', 'J-Pop / City Pop', 'LP', 34000, 5, '/images/albums/extra_02.webp', 0, ''),
('TRANSIT', 'Yasuha', 'J-Pop / City Pop', 'CD', 22000, 5, '/images/albums/extra_03.webp', 0, ''),
('BLUE BLOOD', 'X JAPAN', 'J-Pop / J-Rock', 'LP', 34000, 5, '/images/albums/extra_04.webp', 1, 'J-Rock 스타일을 듣고 싶을 때 추천합니다.'),
('Jealousy', 'X JAPAN', 'J-Pop / J-Rock', 'CD', 22000, 5, '/images/albums/extra_05.webp', 0, ''),
('True', 'L’Arc-en-Ciel', 'J-Pop / J-Rock', 'CD', 22000, 5, '/images/albums/extra_06.webp', 0, ''),
('Illmatic', 'Nas', 'Hip-Hop / Boom Bap', 'LP', 34000, 5, '/images/albums/extra_07.webp', 1, 'Boom Bap 스타일을 듣고 싶을 때 추천합니다.'),
('Ready to Die', 'The Notorious B.I.G.', 'Hip-Hop / Boom Bap', 'CD', 22000, 5, '/images/albums/extra_08.webp', 0, ''),
('All Eyez on Me', '2Pac', 'Hip-Hop / West Coast', 'CD', 22000, 5, '/images/albums/extra_09.webp', 1, 'West Coast 스타일을 듣고 싶을 때 추천합니다.'),
('ASTROWORLD', 'Travis Scott', 'Hip-Hop / Trap', 'CD', 22000, 5, '/images/albums/extra_10.webp', 1, 'Trap 스타일을 듣고 싶을 때 추천합니다.'),
('Luv Is Rage 2', 'Lil Uzi Vert', 'Hip-Hop / Trap', 'LP', 34000, 5, '/images/albums/extra_11.webp', 0, ''),
('DS2', 'Future', 'Hip-Hop / Trap', 'CD', 22000, 5, '/images/albums/extra_12.webp', 0, ''),
('Voodoo', 'D’Angelo', 'R&B / Neo Soul', 'CD', 22000, 5, '/images/albums/extra_13.webp', 1, 'Neo Soul 스타일을 듣고 싶을 때 추천합니다.'),
('Baduizm', 'Erykah Badu', 'R&B / Neo Soul', 'CD', 22000, 5, '/images/albums/extra_14.webp', 0, ''),
('Who Is Jill Scott? Words and Sounds, Vol. 1', 'Jill Scott', 'R&B / Neo Soul', 'CD', 22000, 5, '/images/albums/extra_15.webp', 0, ''),
('Blond', 'Frank Ocean', 'R&B / Alternative', 'CD', 22000, 5, '/images/albums/extra_16.webp', 1, 'Alternative 스타일을 듣고 싶을 때 추천합니다.'),
('SOS', 'SZA', 'R&B / Alternative', 'CD', 22000, 5, '/images/albums/extra_17.webp', 0, ''),
('After Hours', 'The Weeknd', 'R&B / Alternative', 'CD', 22000, 5, '/images/albums/extra_18.webp', 0, '');
START TRANSACTION;
INSERT INTO albums (title, artist, genre, format, price, stock, image_url, hidden)
SELECT t.title, t.artist, t.genre, t.format, t.price, t.stock, t.image_url, 0
FROM tmp_extra_albums t
WHERE NOT EXISTS (SELECT 1 FROM albums a WHERE a.title = t.title AND a.artist = t.artist AND a.format = t.format);
INSERT INTO album_recommendations (album_id, enabled, reason)
SELECT a.id, t.enabled, t.reason FROM tmp_extra_albums t
JOIN albums a ON a.title = t.title AND a.artist = t.artist AND a.format = t.format
LEFT JOIN album_recommendations r ON r.album_id = a.id WHERE r.album_id IS NULL;
COMMIT;
SELECT a.genre, COUNT(*) AS total FROM albums a JOIN tmp_extra_albums t ON a.title = t.title AND a.artist = t.artist AND a.format = t.format GROUP BY a.genre ORDER BY a.genre;
DROP TEMPORARY TABLE tmp_extra_albums;
