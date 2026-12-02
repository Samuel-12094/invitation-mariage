'use strict';

const crypto = require('node:crypto');

const PLACES_MAX = 20;

function repondre(res, statut, corps) {
  res.statusCode = statut;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(corps));
}

function egalesEnTempsConstant(a, b) {
  const gauc = crypto.createHash('sha256').update(String(a), 'utf8').digest();
  const droit = crypto.createHash('sha256').update(String(b), 'utf8').digest();
  return crypto.timingSafeEqual(gauc, droit);
}

module.exports = function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return repondre(res, 405, { valide: false, raison: 'Méthode non autorisée.' });
  }

  const secret = process.env.INVITATION_SECRET;
  if (!secret) {
    return repondre(res, 501, {
      valide: false,
      raison:
        "La vérification n'est pas configurée sur le serveur : la variable INVITATION_SECRET manque.",
    });
  }

  const requete = req.query || {};
  const charge = String(requete.d == null ? '' : requete.d);
  const signature = String(requete.s == null ? '' : requete.s);

  if (!charge || !signature) {
    return repondre(res, 400, {
      valide: false,
      raison: 'Lien incomplet : des paramètres sont manquants.',
    });
  }

  const attendue = crypto.createHmac('sha256', secret).update(charge, 'utf8').digest('base64url');
  if (!egalesEnTempsConstant(attendue, signature)) {
    return repondre(res, 200, {
      valide: false,
      raison: "Signature invalide : cette invitation n'a pas été émise par les mariés.",
    });
  }

  let donnees;
  try {
    donnees = JSON.parse(Buffer.from(charge, 'base64url').toString('utf8'));
  } catch {
    return repondre(res, 200, { valide: false, raison: 'Contenu illisible.' });
  }

  const nom = typeof donnees.n === 'string' ? donnees.n.trim() : '';
  const places = Number(donnees.p);
  const code = typeof donnees.c === 'string' ? donnees.c.trim() : '';

  if (!nom || !code || !Number.isInteger(places) || places < 1 || places > PLACES_MAX) {
    return repondre(res, 200, { valide: false, raison: 'Contenu incomplet ou incohérent.' });
  }

  return repondre(res, 200, { valide: true, nom, places, code });
};
