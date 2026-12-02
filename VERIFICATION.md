# Vérification des invitations

Chaque carte porte un QR code qui ouvre une page de contrôle. Le contrôle ne se contente pas d’afficher un nom : il vérifie que l’invitation a bien été signée par les mariés. Un nom ou un nombre de places modifié est refusé.

## Les deux fonctions serveur

| Route | Rôle |
|---|---|
| `POST /api/signer` | Protégée par le code d’accès. Reçoit le nom et les places, renvoie un code court et l’adresse signée du QR. |
| `GET /api/verifier?d=…&s=…` | Vérifie la signature et renvoie le nom, les places et le code, ou un refus. |

Les fichiers sont dans `api/signer.js` et `api/verifier.js`. Ce sont des fonctions sans état : aucun registre d’invités n’est tenu.

## Variables à poser sur Vercel

| Variable | Contenu |
|---|---|
| `INVITATION_SECRET` | secret de signature, 32 octets aléatoires générés une fois |
| `CODE_PRIVE` | le code d’accès de l’espace privé, en clair |

Générer le secret :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Sans ces variables, les deux fonctions répondent 501 et rien ne peut être signé ni vérifié. Le site public continue de fonctionner.

Variable facultative : `PUBLIC_URL` (par exemple `https://invitation-mariage-isabelle-robert.vercel.app`) si l’adresse déduite de la requête n’est pas la bonne.

## Pourquoi c’est infalsifiable

L’adresse du QR contient les données et leur signature :

```
https://site/verifier?d=<données>&s=<signature>
```

- `d` est le contenu de l’invitation (nom, places, code) encodé en base64url.
- `s` est un HMAC-SHA256 de `d`, calculé avec `INVITATION_SECRET`.
- Modifier le nom ou le nombre de places change `d` et invalide `s`.
- Fabriquer une nouvelle invitation exige le secret, qui ne quitte jamais le serveur.
- Le navigateur ne reçoit que des adresses déjà signées, jamais le secret.

La comparaison des signatures se fait en temps constant.

## Ce que la signature ne protège pas

1. **Le prêt du QR.** Un invité peut transmettre son image à un tiers. La mention « non transférable » reste une règle humaine, contrôlée par le nom affiché à l’entrée.
2. **La révocation.** Une invitation émise reste valide. La retirer exigerait de changer le secret, ce qui invaliderait toutes les autres.
3. **L’entrée unique.** Sans stockage, un même QR peut être présenté deux fois. Compter les entrées demanderait une base de données.
4. **Le réseau.** La vérification interroge le serveur. Sans connexion au lieu de réception, la page l’indique et renvoie vers la liste papier.
5. **La falsification de l’image.** Quelqu’un pourrait dessiner une carte avec un QR pointant ailleurs : la page de contrôle afficherait alors un refus, puisque la signature manquerait.

## Procédure à l’entrée

1. Scanner le QR code de la carte avec l’appareil photo du téléphone.
2. La page affiche « Invitation authentique », le nom, le nombre de places et le code.
3. Comparer le nom affiché avec la personne présente, puis avec la liste papier.
4. En cas de refus ou de réseau indisponible, se reporter à la liste papier.

## Tester en local

```bash
node -e "process.env.PUBLIC_URL='https://exemple.test'; process.env.INVITATION_SECRET='secret-de-test'; process.env.CODE_PRIVE='code-de-test'; require('./api/signer.js')({method:'POST',headers:{},body:{code:'code-de-test',nom:'Awa Dossou',places:2}},{setHeader(){},end(v){console.log(v)}});"
```

Le code d’accès réel n’est jamais écrit dans le dépôt : remplacez `code-de-test` par le vôtre uniquement dans un terminal local.

Le QR code est produit par `assets/qr.js` (qrcode-generator, licence MIT), exécuté dans le navigateur : aucune requête vers un service externe.
