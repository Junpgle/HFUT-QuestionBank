import { SEGMENT_TRACK, cn, segmentedItem } from './styles.js';

/**
 * iOS 风格分段控件。
 * - scrollable：单行横向滑动，用于窄屏下的页签。
 * - wrapOnMobile：手机上按每行三个换行，桌面单行等分。
 */
export function Segmented({ label, options, value, onChange, className = '', scrollable = false, wrapOnMobile = false }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        SEGMENT_TRACK,
        scrollable && 'no-scrollbar overflow-x-auto',
        wrapOnMobile && 'flex-wrap md:flex-nowrap',
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={segmentedItem(option.value === value, cn(
            !scrollable && (wrapOnMobile ? 'basis-1/3 md:basis-0 md:flex-1' : 'flex-1'),
            option.className,
          ))}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}
