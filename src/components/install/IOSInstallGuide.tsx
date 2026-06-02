import { Share, Smartphone, X } from 'lucide-react';
import { usePermissionStatus } from '../../hooks/usePermissionStatus';
import { useAppStore } from '../../stores/appStore';

export function IOSInstallGuide() {
  const status = usePermissionStatus();
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);

  if (!status || status.deviceType !== 'ios' || status.standaloneMode || settings.iosInstallGuideDismissed) {
    return null;
  }

  return (
    <aside className="install-guide" role="dialog" aria-labelledby="install-guide-title" aria-modal="false">
      <button className="icon-button guide-close" type="button" onClick={() => void updateSettings({ iosInstallGuideDismissed: true })} aria-label="关闭安装引导">
        <X size={18} />
      </button>
      <Smartphone size={28} />
      <h2 id="install-guide-title">将应用添加到主屏幕</h2>
      <p>添加后可以离线使用，并在支持条件满足时接收日程提醒。</p>
      <ol>
        <li>
          点击 Safari 底部 <Share size={16} aria-label="分享" /> 分享按钮
        </li>
        <li>找到“添加到主屏幕”</li>
        <li>点击“添加”完成安装</li>
      </ol>
      <button className="button primary" type="button" onClick={() => void updateSettings({ iosInstallGuideDismissed: true })}>
        知道了
      </button>
    </aside>
  );
}
