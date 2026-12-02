'use strict';

const crypto = require('node:crypto');

// Alphabet sans caractères ambigus : ni 0/O, ni 1/I/L.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const LONGUEUR_CODE = 6;
const PLACES_MAX = 20;
const NOM_MAX = 60;
const NOM_MIN = 2;

// Limitation d'usage, en mémoire et par instance : elle ralentit une attaque
// par force brute sans prétendre l'arrêter. Une instance froide repart à zéro.
const FENETRE_MS = 15 * 60 * 1000;
const ESSAIS_MAX = 5;
const essais = new Map();

function repondre(res, statut, corps) {
  res.statusCode = statut;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(corps));
}

function normaliserCode(valeur) {
  return String(valeur == null ? '' : valeur).trim().toLowerCase();
}

function egalesEnTempsConstant(a, b) {
  const gauc = crypto.createHash('sha256').update(String(a), 'utf8').digest();
  const droit = crypto.createHash('sha256').update(String(b), 'utf8').digest();
  return crypto.timingSafeEqual(gauc, droit);
}

function genererCode() {
  let code = '';
  for (let i = 0; i < LONGUEUR_CODE; i += 1) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
}

function signature(charge, secret) {
  return crypto.createHmac('sha256', secret).update(charge, 'utf8').digest('base64url');
}

function tropDEssais(cle) {
  const maintenant = Date.now();
  if (essais.size > 500) {
    for (const [k, v] of essais) {
      if (maintenant - v.depuis > FENETRE_MS) essais.delete(k);
    }
  }
  const entree = essais.get(cle);
  if (!entree || maintenant - entree.depuis > FENETRE_MS) {
    essais.set(cle, { depuis: maintenant, nombre: 0 });
    return false;
  }
  return entree.nombre >= ESSAIS_MAX;
}

function noterEchec(cle) {
  const entree = essais.get(cle) || { depuis: Date.now(), nombre: 0 };
  entree.nombre += 1;
  essais.set(cle, entree);
}

function lireCorps(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.length) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

function nettoyerNom(valeur) {
  return String(valeur == null ? '' : valeur)
    .replace(/\s+/g, ' ')
    .trim();
}

function nomValide(nom) {
  if (nom.length < NOM_MIN || nom.length > NOM_MAX) return false;
  return /^[\p{L}\p{M}][\p{L}\p{M}\s'’.\-]*$/u.test(nom);
}

function adresseDuSite(req) {
  const declare = String(process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (declare) return declare;
  const hote = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!hote) return '';
  return `https://${hote}`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return repondre(res, 405, { erreur: 'Méthode non autorisée.' });
  }

  const secret = process.env.INVITATION_SECRET;
  const codePrive = process.env.CODE_PRIVE;
  if (!secret || !codePrive) {
    return repondre(res, 501, {
      erreur:
        "La signature n'est pas configurée sur le serveur : les variables INVITATION_SECRET et CODE_PRIVE manquent.",
    });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'inconnu';
  if (tropDEssais(ip)) {
    return repondre(res, 429, {
      erreur: 'Trop de tentatives de code. Réessayez dans quinze minutes.',
    });
  }

  const corps = lireCorps(req);

  if (!egalesEnTempsConstant(normaliserCode(corps.code), normaliserCode(codePrive))) {
    noterEchec(ip);
    return repondre(res, 401, { erreur: "Code d'accès refusé." });
  }

  const nom = nettoyerNom(corps.nom);
  if (!nomValide(nom)) {
    return repondre(res, 400, {
      erreur: `Le nom doit contenir entre ${NOM_MIN} et ${NOM_MAX} caractères, sans chiffres ni symboles.`,
    });
  }

  const places = Number(corps.places);
  if (!Number.isInteger(places) || places < 1 || places > PLACES_MAX) {
    return repondre(res, 400, {
      erreur: `Le nombre de places doit être un entier entre 1 et ${PLACES_MAX}.`,
    });
  }

  const base = adresseDuSite(req);
  if (!base) {
    return repondre(res, 500, { erreur: "Impossible de déterminer l'adresse du site." });
  }

  const code = genererCode();
  const charge = Buffer.from(JSON.stringify({ n: nom, p: places, c: code }), 'utf8').toString(
    'base64url',
  );
  const s = signature(charge, secret);

  return repondre(res, 200, {
    code,
    url: `${base}/verifier?d=${charge}&s=${s}`,
  });
};
