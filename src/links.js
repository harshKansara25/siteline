// Takes the codes out of a link that only say who shared it or which advert it came from. Everything else stays exactly as it was written.
const CODES = /^(utm_\w+|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|yclid|ysclid|twclid|ttclid|li_fat_id|igsh|igshid|mc_cid|mc_eid|mkt_tok|_hsenc|_hsmi|__hssc|__hstc|__hsfp|hsctatracking|vero_id|vero_conv|oly_anon_id|oly_enc_id|ml_subscriber|ml_subscriber_hash|rb_clickid|wickedid|_openstat|srsltid|epik)$/i;
const SHARED = /(^|\.)(youtube\.com|youtu\.be|spotify\.com)$/; // on these, "si" says who shared it; elsewhere it can mean anything
const SIGNED = /^(x-amz-|x-goog-)?(sig|sign|signature|hmac)$/i; // a signed link stops working when any part of it changes
function clean(link) {
  const m = /^(https?:\/\/[^?#]*)\?([^#]*)(#.*)?$/is.exec(link); if (!m) return link;
  const all = m[2].split('&'), name = p => { const n = p.split('=')[0]; try { return decodeURIComponent(n); } catch { return n; } };
  if (all.some(p => SIGNED.test(name(p)))) return link;
  let shared = false; try { shared = SHARED.test(new URL(link).hostname); } catch {}
  const keep = all.filter(p => !CODES.test(name(p)) && !(shared && name(p) === 'si'));
  return keep.length === all.length ? link : m[1] + (keep.length ? '?' + keep.join('&') : '') + (m[3] || '');
}
module.exports = { clean };
