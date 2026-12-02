# Espace privé des invitations

Page réservée à Isabelle et Robert pour préparer la carte d’un invité, une par une, puis la partager depuis leur propre WhatsApp. Aucun envoi automatique, aucun jeton WhatsApp, aucun frais.

## Accès

- Adresse : `/espace-prive`, non liée depuis le site public, exclue de `robots.txt` et marquée `noindex, nofollow`. L'extension `.html` est masquée par `vercel.json` (`cleanUrls`).
- Un code d’accès est demandé à l’ouverture. Il est communiqué séparément et n’est pas écrit dans ce fichier.
- La casse et les espaces superflus sont ignorés : « Code1212 » et « code1212 » ouvrent la même porte.
- Le déverrouillage vaut pour l’onglet en cours. Le bouton « Verrouiller » referme l’accès immédiatement.

### Changer le code

Le fichier ne contient que l’empreinte SHA-256 du code, jamais le code lui-même. Deux endroits doivent rester cohérents : `CODE_HASH` dans `espace-prive.html` et la variable `CODE_PRIVE` sur Vercel.

```bash
node -e "console.log(require('crypto').createHash('sha256').update('nouveau-code'.toLowerCase()).digest('hex'))"
```

Remplacez `CODE_HASH` par la sortie de la commande, puis mettez à jour `CODE_PRIVE` sur Vercel avec le code en clair : le serveur en a besoin pour signer les cartes.

## Parcours

1. Saisir le prénom, le nom et le nombre de places de l’invité.
2. « Générer la carte » : le serveur signe l’invitation et renvoie un code court, la carte est dessinée dans le navigateur.
3. « Partager sur WhatsApp » ouvre le menu natif du téléphone avec l’image : choisir WhatsApp, puis la conversation de l’invité.
4. « Télécharger l’image » enregistre le PNG de la carte.
5. « Copier le message » place le texte d’accompagnement dans le presse-papiers. S’il est bloqué par le navigateur, le message s’affiche sous « Message à joindre » pour être copié à la main.

Si le menu natif n’est pas disponible (ordinateur, navigateur ancien), l’image est téléchargée et le message copié : il reste à joindre l’image dans WhatsApp.

## Ce qui est envoyé, ce qui reste local

| Donnée | Destination |
|---|---|
| Nom de l’invité, nombre de places, code d’accès | envoyés au serveur pour signature, jamais stockés |
| Carte (image) | dessinée dans le navigateur, jamais envoyée |
| Codes déjà émis, noms servis | stockage local du navigateur, effaçables par « Effacer » |

Le serveur ne tient aucun registre des invités : il signe et il vérifie, il ne mémorise rien.

## Limites assumées

- Le code d’accès protège l’usage, pas l’accès technique : il arrête un visiteur curieux, pas quelqu’un qui inspecte la page. Il est aussi vérifié par le serveur avant toute signature.
- Le menu de partage appartient au système : la conversation n’est jamais présélectionnée.
- Le partage natif est fiable sur Android et iOS. Sur ordinateur, le repli téléchargement prend le relais.
- La carte est personnalisée au nom et au nombre de places. Le fond floral est dessiné dans le navigateur, il ne reprend pas les illustrations du modèle fourni.
- Le dessin de la carte est celui déjà en place : il est retenu tel quel, aucune refonte n'est prévue.
- L’historique « Invités servis depuis cet appareil » reste dans le navigateur utilisé, sans synchronisation entre appareils.

## Mise en ligne

Après un envoi des fichiers sur GitHub, Vercel republie le site. Vérifier ensuite que `/espace-prive` demande bien le code, qu’une carte se génère, et que son QR code ouvre une page de contrôle valide. La configuration du serveur de signature est décrite dans `VERIFICATION.md`.
