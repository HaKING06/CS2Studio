# CS2Studio Ortak Ajan Çalışma ve Devir Kuralları

Bu depo **Antigravity** ve **ChatGPT/Codex** ajanları ile eş zamanlı geliştirilmektedir. Her iki ajanın da proje bağlamını, güncel durumu ve birbirinin teslimlerini kaybetmeden çalışabilmesi için aşağıdaki protokol zorunludur.

## 1. Ana Çalışma Kopyası ve Canlı Adres

- **Ana çalışma kopyası:** `C:\GitHub\CS2Studio`
- **Canlı yayın adresi:** `https://cs2studio.haking.tr/`
- Masaüstündeki `.git` içermeyen eski kopyaya (`C:\Users\halit\Desktop\WEB\CS2Studio`) değişiklik yapma; tüm geliştirme ve Git işlemleri `C:\GitHub\CS2Studio` içinde yürütülür.

## 2. Yeni Oturum Başlangıcında Okuma Sırası

1. İlk olarak mutlaka [`docs/handoff/LATEST.md`](docs/handoff/LATEST.md) dosyasını oku.
2. Görevin kapsamına göre ilgili referansları incele:
   - Mimari, modüller, rota/dil yapısı, veri kaynakları, tarayıcı depolaması, build ve dağıtım akışı için: [`docs/handoff/PROJECT.md`](docs/handoff/PROJECT.md)
   - Geçmiş teslimler, sürüm kronolojisi, yapılan doğrulamalar ve kalan işler için: [`docs/handoff/HISTORY.md`](docs/handoff/HISTORY.md)

## 3. Düzenlemeye Başlamadan Önce Git ve Eş Zamanlılık Kontrolleri

Herhangi bir dosya düzenlemeden önce çalışma ağacını ve uzak referansı kontrol et:

```powershell
git status
git branch --show-current
git diff
git -c http.sslBackend=openssl fetch origin --prune --tags
```

- **Windows TLS notu:** Bu ortamda standart `git fetch`/`git push` komutları `schannel: SEC_E_UNTRUSTED_ROOT` hatası verebilir; ağ içeren Git komutlarında `-c http.sslBackend=openssl` kullan.
- **Otomatik değiştirme yapma:** Uzak `origin/main` ile yerel `HEAD` arasında fark varsa (ör. `github-actions[bot]` veri senkronizasyon commit'leri), görev açıkça istemedikçe `git pull`, `git merge` veya `git reset` ile çalışma ağacını otomatik değiştirme; önce durumu kullanıcıya/devir notuna bildir.
- **Eş zamanlı oturum izolasyonu:** Antigravity ve ChatGPT/Codex aynı anda çalışıyorsa mümkün olduğunca ayrı bir `branch` veya `git worktree` açarak çalış.
- **Kayıt koruma:** `docs/handoff/*` dosyalarını güncellerken diğer ajanın mevcut kayıtlarını ve notlarını koru; üzerine ezme.

## 4. Görev Tamamlandığında Devir Güncelleme Zorunluluğu

Tamamlanan her değişiklikten sonra işi yapan ajan şu güncellemeleri yapmadan işi bitmiş saymaz:

1. **[`docs/handoff/HISTORY.md`](docs/handoff/HISTORY.md):** En üste yeni bir teslim kaydı ekle (Tarih, Ajan, Sürüm, Dal ve Commit, Değişiklik Özeti, Etkilenen Dosyalar, Yapılan Doğrulamalar, Kalan İşler).
2. **[`docs/handoff/LATEST.md`](docs/handoff/LATEST.md):** Güncel durumu, dayanak commit/dal bilgisini, son teslimi, yapılan kontrolleri, doğrulanmamış noktaları ve ilk sonraki adımı yenile (geçmiş kayıtları `LATEST.md` içinde biriktirme, `HISTORY.md`'ye taşı).
3. **[`docs/handoff/PROJECT.md`](docs/handoff/PROJECT.md):** Kalıcı proje bilgisi (modüller, rotalar, diller, veri akışı, depolama anahtarları, build/deploy komutları veya sürüm özeti) değiştiyse güncelle.

### Zorunlu Atıf ve Doğruluk Kuralları

- **Ajan adı:** İşi yapan ajan olarak yalnızca **`Antigravity`** veya **`ChatGPT/Codex`** yaz.
- **Otomatik commit'ler:** `.github/workflows/sync-major.yml` tarafından atılan `github-actions[bot]` (`chore(data): auto-sync PGL Major Singapore 2026 live results`) commit'lerini asla bir ajana atfetme.
- **Belirsiz geçmiş işler:** Hangi ajanın yaptığı Git veya doğrulanabilir kayıtlardan anlaşılamıyorsa `"ajan doğrulanamadı"` yaz.
- **Canlı dağıtım:** Canlı dağıtım bilgisini yalnızca gerçekten doğrulandıysa kaydet; erişilebilir kayıtlardan commit SHA'sı doğrulanamıyorsa bunu açıkça belirt.
- **Gizlilik / Güvenlik:** Dokümanlara hiçbir zaman API anahtarı, token, parola veya özel oturum içeriği yazma.
- **Sürüm tutarlılığı:** Sürüm yükseltilirken `package.json` (`version` ve `description`), `package-lock.json`, `README.md`, `src/layouts/BaseLayout.astro`, `src/utils/storage.js` ve `src/utils/autoexecCompiler.js` içindeki sürüm referanslarının uyumunu kontrol et.
