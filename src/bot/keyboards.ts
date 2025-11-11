import { InlineKeyboard } from 'grammy';

export function getModeSelectionKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('📅 Today', 'mode:today')
    .text('📦 Archive', 'mode:archive')
    .row()
    .text('💎 Archive Plus', 'mode:archive_plus');
}

export function getStoryNavigationKeyboard(
  current: number,
  total: number,
  username: string
): InlineKeyboard {
  const keyboard = new InlineKeyboard();

  // Навигация
  if (current > 0) {
    keyboard.text('◀️ Prev', `story:${username}:${current - 1}`);
  }

  keyboard.text(`${current + 1}/${total}`, 'story:info');

  if (current < total - 1) {
    keyboard.text('Next ▶️', `story:${username}:${current + 1}`);
  }

  // Кнопка скачать
  keyboard.row().text('⬇️ Download', `download:${username}:${current}`);

  return keyboard;
}

