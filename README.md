# Invitation de mariage

Site d'une seule page, pensé pour le téléphone. Aucune installation nécessaire.

## Contenu du dossier

- `index.html` : le site. **Tous les textes sont tout en haut du fichier**, dans le bloc « CONTENU À MODIFIER ».
- `photos/` : remplacez les images en gardant exactement les mêmes noms.
  - `accueil.jpg` : photo plein écran de l'accueil (idéalement verticale, 1080 × 1920)
  - `galerie-1.jpg`, `galerie-2.jpg`, `galerie-3.jpg` : les 3 photos de la galerie

Attention : les mariés avaient demandé **3 photos au total** sur le site. Il y en a maintenant 4 (l'accueil + 3 en galerie). Pour revenir à 3, supprimez une ligne dans la section `galerie` d'`index.html`.

- `carte/` : l'ancienne carte d'invitation (`carte-invitation.pdf`) et son aperçu (`carte-apercu.jpg`). Ces fichiers ne comptent pas dans les 3 photos. La carte utilisée aujourd'hui est générée par l'espace privé, une par invité.
- `espace-prive.html` : l'espace des mariés, publié sur `/espace-prive`, protégé par un code, qui génère la carte de chaque invité.
- `verifier.html` : la page de contrôle, publiée sur `/verifier`, ouverte par le QR code de la carte.
- `api/` : les deux fonctions serveur qui signent et vérifient les invitations.
- `assets/qr.js` : le générateur de QR code (MIT), exécuté dans le navigateur.
- `vercel.json` : masque l'extension `.html` dans les adresses du site (`cleanUrls`).

## Modifier le site

1. Ouvrez `index.html` dans un éditeur de texte (VS Code, Bloc-notes…).
2. Changez les textes entre guillemets (prénoms, date, lieu, programme, lien du formulaire…).
3. Double-cliquez sur `index.html` pour vérifier dans votre navigateur.

Les sections « Notre histoire » et « Tenue » sont masquées pour l'instant (`afficher: false`). Passez-les à `true` quand vous avez les vrais textes et les vraies photos.

Format de la date : `AAAA-MM-JJTHH:MM:SS+01:00` (le `+01:00` correspond à l'heure du Bénin).

## Lancer en local

Le site public se consulte en ouvrant `index.html` : aucune installation n'est nécessaire.

La génération d'une carte a besoin des deux fonctions de `api/`. Elles ne démarrent pas toutes seules : il faut le serveur de développement de Vercel, qui sert les pages et les routes `/api/*`.

1. Installez Node.js si ce n'est pas déjà fait.
2. À la racine du projet, lancez `npx vercel dev`.
3. La première fois, la commande demande de vous connecter à Vercel et de lier le projet.
4. Créez un fichier `.env.local` à la racine, non versionné, avec les deux variables :

   ```
   INVITATION_SECRET=un-secret-long-et-aleatoire
   CODE_PRIVE=le-code-de-l-espace
   ```

5. Le site est servi sur `http://localhost:3000`, avec `/espace-prive` et `/verifier`.

Sans `INVITATION_SECRET` et `CODE_PRIVE`, les deux routes répondent 501 et aucune carte ne peut être signée. Le détail des variables est dans `VERIFICATION.md`.

## Espace privé des invitations

La page `/espace-prive` est réservée aux mariés. Protégée par un code d'accès, elle demande le prénom, le nom et le nombre de places d'un invité, fait signer l'invitation par le serveur, dessine la carte avec son QR code, puis la partage par le menu natif du téléphone vers WhatsApp. Aucun envoi automatique, aucun jeton WhatsApp, aucun frais. Détails : `ESPACE-PRIVE.md`.

## Contrôle à l'entrée

Le QR code de chaque carte ouvre `/verifier`, qui vérifie la signature et affiche le nom et le nombre de places. Un nom modifié est refusé. Configuration des variables serveur et limites du dispositif : `VERIFICATION.md`.

## Mise en ligne

Voir les étapes GitHub + Vercel données avec le projet. Après chaque modification, renvoyez les fichiers sur GitHub : Vercel met le site à jour tout seul.
