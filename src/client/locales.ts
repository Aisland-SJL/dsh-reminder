/**
 * reminder locale namespace: settings copy. The popup itself is a native
 * desktop notification; its two titles are picked by uiIsChinese().
 */

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  'nav': '提醒',
  'settings.title': '提醒弹窗',
  'settings.subtitle': '任务完成、或对话等你许可或回复时，在屏幕右下角弹出桌面通知并响一声提示音；点击通知回到 DSH 并打开那个对话。',
  'settings.approval': '等待提醒',
  'settings.approvalDesc': '对话等你许可或回复时，弹出右下角通知。',
  'settings.completion': '完成提醒',
  'settings.completionDesc': '任务完成时弹出右下角通知，短暂停留后自动消失。',
  'settings.duration': '通知停留时长',
  'settings.durationDesc': '通知自动消失前的停留秒数（3–5 秒）。',
  'settings.failure': '失败/取消提醒',
  'settings.failureDesc': '任务失败或被取消时也弹出提醒。尚未启用。',
  'settings.permission': '桌面通知权限',
  'settings.permissionAsk': '尚未授权——点击右侧按钮，在浏览器弹窗中选择「允许」。',
  'settings.permissionGranted': '已允许，通知可以正常弹出。',
  'settings.permissionDenied': '已被拒绝——请在浏览器地址栏左侧的站点设置中改为「允许」。',
  'settings.permissionUnsupported': '当前浏览器不支持桌面通知。',
  'settings.permissionButton': '开启并测试通知',
  'settings.testTitle': '测试通知',
  'settings.testBody': '通知通道正常！任务完成或对话等你时，就会这样提醒你。',
  'settings.log': '最近记录',
  'settings.logDesc': '插件发现了什么、交给系统了什么，最新的在最上面。反馈「没弹窗」时请附上这一段。',
  'settings.logEmpty': '还没有记录。',
} satisfies Record<string, string>

/** The reminder namespace key union. */
export type ReminderKey = keyof typeof zh

/** English dictionary, checked complete against the zh key set. */
export const en = {
  'nav': 'Reminders',
  'settings.title': 'Reminder notifications',
  'settings.subtitle': 'A desktop notification with a short chime at the bottom-right of the screen when a task completes or a conversation waits for your approval or answer; clicking it brings you back to DSH and opens that conversation.',
  'settings.approval': 'Waiting reminders',
  'settings.approvalDesc': 'Notify when a conversation waits for your approval or your answer.',
  'settings.completion': 'Completion reminders',
  'settings.completionDesc': 'Notify when a task completes; the popup fades after a short delay.',
  'settings.duration': 'Notification duration',
  'settings.durationDesc': 'How many seconds a notification stays before it disappears (3–5 s).',
  'settings.failure': 'Failure / cancel reminders',
  'settings.failureDesc': 'Also notify when a task fails or is cancelled. Not available yet.',
  'settings.permission': 'Desktop notification permission',
  'settings.permissionAsk': 'Not granted yet — click the button and choose Allow in the browser prompt.',
  'settings.permissionGranted': 'Allowed; notifications can appear.',
  'settings.permissionDenied': 'Denied — change it to Allow in the browser site settings (lock icon).',
  'settings.permissionUnsupported': 'Desktop notifications are not supported by this browser.',
  'settings.permissionButton': 'Enable and test notifications',
  'settings.testTitle': 'Test notification',
  'settings.testBody': 'The notification channel works! Completion and waiting popups will look like this.',
  'settings.log': 'Recent activity',
  'settings.logDesc': 'What the plugin noticed and what it handed to the system, newest first. Include this when reporting a popup that did not appear.',
  'settings.logEmpty': 'Nothing yet.',
} satisfies Record<ReminderKey, string>

/** Locale namespace id registered under ctx.locale. */
export const NS = 'reminder'

/** Whether the page is shown in Chinese (document language first, then the browser's). */
export function uiIsChinese(): boolean {
  let lang = ''
  try {
    lang = document.documentElement?.lang || navigator.language || ''
  } catch {
    // No DOM: fall through to Chinese, the plugin's original copy.
    return true
  }
  return lang === '' || lang.toLowerCase().startsWith('zh')
}
