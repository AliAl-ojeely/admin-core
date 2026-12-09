import { FiChevronUp, FiChevronDown, FiRotateCcw } from 'react-icons/fi';
import { useWorkspace } from '../../../app/context';
import {
  defaultLayout,
  setWidgetVisible,
  shiftWidget,
  widgetCatalog,
} from '../../../core/widgets/layout';
import type { WidgetLayout } from '../../../core/widgets/layout';

export function WidgetEditor({
  layout,
  onChange,
  onSave,
  onCancel,
  saveFailed,
}: {
  layout: WidgetLayout;
  onChange: (layout: WidgetLayout) => void;
  onSave: () => void;
  onCancel: () => void;
  saveFailed: boolean;
}) {
  const { t } = useWorkspace();
  return (
    <section className="surface widget-editor" aria-labelledby="widget-editor-title">
      <div className="widget-editor-heading">
        <div>
          <h2 id="widget-editor-title">{t('customizeDashboard')}</h2>
          <p>{t('widgetEditorHint')}</p>
        </div>
        <button
          type="button"
          className="button secondary small"
          onClick={() => onChange(defaultLayout())}
        >
          <FiRotateCcw aria-hidden="true" />
          {t('resetWidgetLayout')}
        </button>
      </div>
      <ul className="widget-editor-list">
        {layout.order.map((id, index) => {
          const widget = widgetCatalog.find((item) => item.id === id)!;
          const title = t(widget.title);
          return (
            <li key={id} data-testid={`widget-control-${id}`}>
              <label>
                <input
                  type="checkbox"
                  checked={!layout.hidden.includes(id)}
                  onChange={(event) => onChange(setWidgetVisible(layout, id, event.target.checked))}
                />
                <span>{title}</span>
              </label>
              <div className="widget-reorder">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${t('moveWidgetEarlier')}: ${title}`}
                  title={`${t('moveWidgetEarlier')}: ${title}`}
                  disabled={index === 0}
                  onClick={() => onChange(shiftWidget(layout, id, -1))}
                >
                  <FiChevronUp aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${t('moveWidgetLater')}: ${title}`}
                  title={`${t('moveWidgetLater')}: ${title}`}
                  disabled={index === layout.order.length - 1}
                  onClick={() => onChange(shiftWidget(layout, id, 1))}
                >
                  <FiChevronDown aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {saveFailed && (
        <p className="widget-save-error" role="alert">
          {t('widgetSaveFailed')}
        </p>
      )}
      <div className="widget-editor-actions">
        <button type="button" className="button secondary" onClick={onCancel}>
          {t('cancel')}
        </button>
        <button type="button" className="button primary" onClick={onSave}>
          {t('saveWidgetLayout')}
        </button>
      </div>
    </section>
  );
}
