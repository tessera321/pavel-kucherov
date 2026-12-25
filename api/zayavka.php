<?php
// Заявка с сайта → письмо Павлу. Сами данные заявки на сервере не сохраняются:
// вне папки сайта лежат только счётчик от спама и журнал «время — итог» без телефонов.
declare(strict_types=1);
ini_set('display_errors', '0');
date_default_timezone_set('Europe/Moscow');

const TO = 'kchrp87@yandex.ru';
const FROM = 'zayavka@pavelkucherov.ru';
const FORMATS = ['Мероприятие', 'Официальное или деловое мероприятие', 'Свадьба или частный праздник'];
const PER_HOUR = 5;   // заявок с одного адреса в час
const PER_DAY = 100;  // заявок всего в сутки

$json = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');
$private = dirname(__DIR__, 2) . '/private';

function finish(int $code, string $text, string $error = ''): never {
    global $json;
    http_response_code($code);
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex');
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $code === 200, 'error' => $error, 'text' => $text], JSON_UNESCAPED_UNICODE);
    } else { // браузер без JavaScript
        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Заявка</title>'
            . '<body style="font:18px/1.6 sans-serif;max-width:32em;margin:15vh auto;padding:0 20px;background:#FAF7F1;color:#16171B"><p>' . $text
            . '</p><p>Телефон: <a href="tel:+79995412771">+7 999 541-27-71</a>, Telegram: <a href="https://t.me/kuchrp">@kuchrp</a></p><p><a href="/">Вернуться на сайт</a></p>';
    }
    exit;
}

function journal(string $result): void {
    global $private;
    @file_put_contents($private . '/zayavki.log', date('Y-m-d H:i:s') . ' ' . $result . "\n", FILE_APPEND | LOCK_EX);
}

function field(string $name): string {
    $v = $_POST[$name] ?? '';
    return is_string($v) ? trim(mb_substr(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '', 0, 200)) : '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    finish(405, 'Здесь принимаются только заявки из формы.', 'method');
}
$origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
if ($origin && !in_array($origin, ['pavelkucherov.ru', 'www.pavelkucherov.ru'], true)) {
    finish(403, 'Заявка отправлена с другого сайта.', 'origin');
}
if (!is_dir($private)) @mkdir($private, 0700, true);
if (field('website') !== '') { // скрытое поле: заполняют только роботы
    journal('робот');
    finish(200, 'Заявка отправлена.');
}

$phone = field('phone');
$digits = preg_replace('/\D/', '', $phone);
if (strlen($digits) < 10 || strlen($digits) > 15 || !preg_match('/^[\d\s()+.\-]+$/u', $phone)) {
    finish(422, 'Проверьте номер телефона: в нём должно быть не меньше 10 цифр.', 'phone');
}
if (strlen($digits) === 10 && $phone[0] !== '+') $digits = '7' . $digits;
if (strlen($digits) === 11 && $digits[0] === '8') $digits = '7' . substr($digits, 1);

$date = field('date');
if ($date !== '') {
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
    if (!$d || $d->format('Y-m-d') !== $date) finish(422, 'Проверьте дату события.', 'date');
    $date = $d->format('d.m.Y');
}
if (field('agree') === '') finish(422, 'Отметьте согласие на обработку персональных данных.', 'agree');
$format = in_array(field('format'), FORMATS, true) ? field('format') : FORMATS[0];

// Ограничение частоты. Адрес посетителя хранится только в виде отпечатка
if ($fh = @fopen($private . '/limit.json', 'c+')) {
    flock($fh, LOCK_EX);
    $now = time();
    $hits = json_decode(stream_get_contents($fh) ?: '[]', true) ?: [];
    $hits = array_values(array_filter($hits, fn($h) => $h[0] > $now - 86400));
    $who = substr(hash('sha256', 'pk' . ($_SERVER['HTTP_X_REAL_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '')), 0, 16);
    $mine = count(array_filter($hits, fn($h) => $h[1] === $who && $h[0] > $now - 3600));
    $stop = $mine >= PER_HOUR || count($hits) >= PER_DAY;
    if (!$stop) $hits[] = [$now, $who];
    rewind($fh);
    ftruncate($fh, 0);
    fwrite($fh, json_encode($hits));
    fclose($fh);
    if ($stop) {
        journal('лимит');
        finish(429, 'Слишком много заявок подряд. Позвоните или напишите в Telegram.', 'limit');
    }
}

$enc = fn(string $s): string => mb_encode_mimeheader($s, 'UTF-8', 'B', "\r\n");
$body = "Новая заявка с сайта pavelkucherov.ru\r\n\r\n"
    . "Телефон: +$digits\r\n"
    . 'Дата события: ' . ($date ?: 'не указана') . "\r\n"
    . "Формат: $format\r\n\r\n"
    . 'Отправлена: ' . date('d.m.Y H:i') . " (Москва)\r\n"
    . "Согласие на обработку персональных данных: дано\r\n\r\n"
    . "Отвечать на это письмо не нужно: позвоните по номеру выше.\r\n";
$headers = [
    'From' => $enc('Сайт Павла Кучерова') . ' <' . FROM . '>',
    'Message-ID' => '<' . bin2hex(random_bytes(12)) . '@pavelkucherov.ru>',
    'Date' => date('r'),
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64',
];
$ok = mail(TO, $enc('Заявка с сайта' . ($date ? " на $date" : '')), chunk_split(base64_encode($body)), $headers, '-f' . FROM);
journal($ok ? 'отправлено' : 'ОШИБКА отправки');
if (!$ok) finish(502, 'Не получилось отправить заявку.', 'mail');
finish(200, 'Заявка отправлена. Я отвечу в течение дня.');
