Arayüz ID ve Class Listesi

Sayfa başlangıçta boş/sıfır açılıyor. Örnek satır, limit ve uyarı kalıpları HTML içindeki template etiketlerinde hazır.

Önemli ID'ler:
- Üst bar: btn-load-demo, btn-reset-data, btn-prev-month, input-month, btn-next-month
- Özet kartları: card-balance, total-balance, balance-meta, total-income, income-count, total-expense, expense-count
- Aylık bütçe çubuğu: overall-budget, overall-budget-percent, overall-budget-remaining, overall-budget-progress, overall-budget-bar, overall-budget-text
- Düzenleme bandı: edit-mode-banner, edit-mode-label, btn-cancel-edit
- Filtre ve tablo: filter-form, filter-search, filter-type, filter-category, filter-date-from, filter-date-to, btn-clear-filters, sort-date, sort-amount, transaction-tbody, transaction-count, empty-state, empty-state-title, empty-state-text
- İşlem formu: transaction-form-section, transaction-form, tx-type-income, tx-type-expense, tx-amount, tx-date, tx-category, tx-description, btn-add-transaction, btn-reset-transaction, form-error (alan hataları için alan-id-error)
- Kategori limitleri: limit-form, limit-category, limit-amount, btn-save-limit, limit-list, limit-count, limit-empty, alert-container
- Şablonlar (template): tpl-transaction-row, tpl-limit-item, tpl-alerts

JS tarafında kullanılacak class'lar:
- is-negative: Bakiye eksiye düşünce card-balance için
- is-warning / is-danger: %80 ve %100 limit durumları için
- alert-warning / alert-danger: %80 ve %100 uyarı kutuları için
- error-text / is-invalid: Form hataları ve hatalı input çerçevesi için
- is-editing: Düzenleme modunda form ve seçili satırı vurgulamak için
- is-asc / is-desc: Tarih ve tutar sıralama yönü için
