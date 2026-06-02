import { Bell, Download, Info, Mic, Smartphone, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { requestNotificationPermission } from '../services/notifications/permission';
import { useAppStore } from '../stores/appStore';
import type { PermissionStatusInfo } from '../types/domain';
import { usePermissionStatus } from '../hooks/usePermissionStatus';

export function SettingsPage() {
  const settings = useAppStore((state) => state.settings);
  const events = useAppStore((state) => state.events);
  const notes = useAppStore((state) => state.notes);
  const tags = useAppStore((state) => state.tags);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const initialPermissionStatus = usePermissionStatus();
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatusInfo | null>(initialPermissionStatus);

  useEffect(() => {
    setPermissionStatus(initialPermissionStatus);
  }, [initialPermissionStatus]);

  async function enableNotifications() {
    const next = await requestNotificationPermission();
    setPermissionStatus(next);
    await updateSettings({ notificationsEnabled: next.notificationPermission === 'granted' });
  }

  function exportData() {
    const payload = {
      version: __APP_VERSION__,
      exportedAt: new Date().toISOString(),
      events,
      notes,
      tags,
      settings
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `calendar-memo-export-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function clearData() {
    if (!window.confirm('这会清除本应用在当前浏览器内的所有本地数据，确定继续吗？')) return;
    localStorage.clear();
    await indexedDB.deleteDatabase('calendar_memo_pwa');
    window.location.reload();
  }

  return (
    <section className="page settings-page" aria-labelledby="settings-title">
      <div className="page-toolbar">
        <div>
          <p className="eyebrow">Settings</p>
          <h1 id="settings-title">设置</h1>
        </div>
      </div>

      <div className="settings-list">
        <section className="settings-section" aria-labelledby="permission-title">
          <div className="section-heading">
            <h2 id="permission-title">
              <Bell size={20} />
              通知权限
            </h2>
            <button className="button primary compact" type="button" onClick={enableNotifications}>
              开启通知
            </button>
          </div>
          <p className="settings-copy">
            当前状态：{permissionStatus?.notificationPermission ?? '检测中'} · {permissionStatus?.canReceivePush ? '可接收提醒' : '暂不可接收推送'}
          </p>
          {permissionStatus?.deviceType === 'ios' && !permissionStatus.standaloneMode && (
            <p className="settings-warning">iOS 需要先添加到主屏幕，才能接收 Web Push 通知。</p>
          )}
        </section>

        <section className="settings-section" aria-labelledby="voice-title">
          <h2 id="voice-title">
            <Mic size={20} />
            语音输入
          </h2>
          <label className="switch-line">
            <input type="checkbox" checked={settings.voiceEnabled} onChange={(event) => void updateSettings({ voiceEnabled: event.target.checked })} />
            <span>显示语音浮动按钮</span>
          </label>
          <label className="field inline">
            <span>默认语言</span>
            <select value={settings.language} onChange={(event) => void updateSettings({ language: event.target.value as typeof settings.language })}>
              <option value="system">跟随系统</option>
              <option value="zh-CN">中文</option>
              <option value="en-US">English</option>
            </select>
          </label>
          <label className="field inline">
            <span>录音超时</span>
            <input
              type="number"
              min={3}
              max={15}
              value={settings.voiceTimeoutSeconds}
              onChange={(event) => void updateSettings({ voiceTimeoutSeconds: Number(event.target.value) })}
            />
          </label>
          <label className="switch-line">
            <input type="checkbox" checked={settings.autoCreateFromVoice} onChange={(event) => void updateSettings({ autoCreateFromVoice: event.target.checked })} />
            <span>识别清晰时自动创建</span>
          </label>
        </section>

        <section className="settings-section" aria-labelledby="calendar-settings-title">
          <h2 id="calendar-settings-title">
            <Smartphone size={20} />
            日历偏好
          </h2>
          <label className="field inline">
            <span>默认提醒</span>
            <select value={settings.defaultReminder} onChange={(event) => void updateSettings({ defaultReminder: Number(event.target.value) })}>
              <option value={5}>5分钟前</option>
              <option value={15}>15分钟前</option>
              <option value={30}>30分钟前</option>
              <option value={60}>1小时前</option>
              <option value={1440}>1天前</option>
            </select>
          </label>
          <label className="field inline">
            <span>开始星期</span>
            <select value={settings.weekStartsOn} onChange={(event) => void updateSettings({ weekStartsOn: Number(event.target.value) as 0 | 1 })}>
              <option value={1}>周一</option>
              <option value={0}>周日</option>
            </select>
          </label>
          <label className="field inline">
            <span>默认时长</span>
            <select value={settings.defaultEventDuration} onChange={(event) => void updateSettings({ defaultEventDuration: Number(event.target.value) })}>
              <option value={30}>30分钟</option>
              <option value={60}>1小时</option>
              <option value={90}>1.5小时</option>
              <option value={120}>2小时</option>
            </select>
          </label>
        </section>

        <section className="settings-section" aria-labelledby="data-title">
          <h2 id="data-title">
            <Download size={20} />
            数据
          </h2>
          <div className="button-row">
            <button className="button ghost" type="button" onClick={exportData}>
              <Download size={18} />
              导出 JSON
            </button>
            <button className="button ghost danger" type="button" onClick={() => void clearData()}>
              <Trash2 size={18} />
              清除本地数据
            </button>
          </div>
        </section>

        <section className="settings-section" aria-labelledby="about-title">
          <h2 id="about-title">
            <Info size={20} />
            关于
          </h2>
          <p className="settings-copy">版本：{__APP_VERSION__}</p>
          <p className="settings-copy">用户数据存储在 IndexedDB；清除普通浏览器缓存不会删除日程和便签。</p>
        </section>
      </div>
    </section>
  );
}
