// Fonction serveur (Vercel) : envoie l'invitation sur WhatsApp via l'API officielle
// WhatsApp Business (Meta). Le message arrive directement dans la discussion WhatsApp
// du destinataire. Les clés ne sont JAMAIS dans le code : elles sont dans les
// « Environment Variables » de Vercel (voir ENVOI-WHATSAPP.md).

const crypto = require('crypto');

// Numéro → format international sans « + » (ex. 2290194133142), ou null si invalide.
// Bénin : 229 + 10 chiffres commençant par 01 (ex. 01 94 13 31 42).
function normaliserNumero(brut, indicatif = '229') {
  const texte = String(brut || '').trim();
  let d = texte.replace(/\D/g, '');
  if (!d) return null;
  if (texte.startsWith('+')) return d.length >= 8 && d.length <= 15 ? d : null;
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith(indicatif) && d.length > 10) { /* déjà international */ }
  else if (indicatif === '229' && d.length === 8) d = indicatif + '01' + d;  // ancien format à 8 chiffres
  else d = indicatif + d;
  if (indicatif === '229' && d.startsWith('229') && d.length !== 13) return null;
  return d.length >= 8 && d.length <= 15 ? d : null;
}

// Les paramètres d'un modèle WhatsApp ne peuvent pas contenir de retour à la ligne.
const proprifier = s => String(s || '').replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 100);

function motDePasseValide(recu, attendu) {
  const a = crypto.createHash('sha256').update(String(recu || '')).digest();
  const b = crypto.createHash('sha256').update(String(attendu || '')).digest();
  return crypto.timingSafeEqual(a, b);
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée.' });

  const {
    WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE,
    WHATSAPP_LANG = 'fr', ENVOI_MOT_DE_PASSE, SITE_URL, INDICATIF_PAYS = '229'
  } = process.env;

  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_TEMPLATE || !ENVOI_MOT_DE_PASSE) {
    return res.status(501).json({ erreur: 'L’envoi WhatsApp n’est pas encore configuré (variables manquantes sur Vercel).' });
  }

  const corps = typeof req.body === 'string' ? safeJson(req.body) : (req.body || {});
  if (!motDePasseValide(corps.motDePasse, ENVOI_MOT_DE_PASSE)) {
    return res.status(401).json({ erreur: 'Mot de passe incorrect.' });
  }

  const prenom = proprifier(corps.prenom), nom = proprifier(corps.nom);
  const complet = [prenom, nom].filter(Boolean).join(' ');
  if (!complet) return res.status(400).json({ erreur: 'Indiquez le nom ou le prénom de l’invité.' });

  const numero = normaliserNumero(corps.numero, INDICATIF_PAYS);
  if (!numero) return res.status(400).json({ erreur: 'Numéro invalide. Exemple : 01 94 13 31 42' });

  const lien = SITE_URL || `https://${req.headers['x-forwarded-host'] || req.headers.host}/`;

  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(WHATSAPP_PHONE_NUMBER_ID)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: numero,
        type: 'template',
        template: {
          name: WHATSAPP_TEMPLATE,
          language: { code: WHATSAPP_LANG },
          // {{1}} = nom de l'invité, {{2}} = lien de l'invitation
          components: [{ type: 'body', parameters: [
            { type: 'text', text: complet },
            { type: 'text', text: lien }
          ] }]
        }
      })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error('WhatsApp API', r.status, JSON.stringify(data));
      const msg = data && data.error && data.error.message ? data.error.message : 'Refus de WhatsApp.';
      return res.status(502).json({ erreur: `WhatsApp a refusé l’envoi : ${msg}` });
    }
    return res.status(200).json({ ok: true, a: complet, numero });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ erreur: 'Impossible de joindre WhatsApp. Réessayez.' });
  }
}

function safeJson(s) { try { return JSON.parse(s); } catch { return {}; } }

module.exports = handler;
module.exports.normaliserNumero = normaliserNumero;
