# Envoyer les invitations par WhatsApp

## Comment ça marche

1. La personne chargée des envois ouvre `https://VOTRE-SITE.vercel.app/envoyer.html`.
2. Elle saisit **prénom, nom, numéro WhatsApp** de l'invité, puis le mot de passe d'envoi.
3. Elle appuie sur **Envoyer** : le message arrive directement dans la discussion WhatsApp de l'invité, avec son nom. Rien à faire de plus.

Le message est du **texte** (pas une image, pas un PDF), avec le lien du site d'invitation.

## Pourquoi une configuration Meta est nécessaire

WhatsApp n'autorise l'envoi automatique à quelqu'un que par son **API officielle (WhatsApp Business Platform)**. Pour écrire en premier à une personne, le message doit suivre un **modèle approuvé par Meta**. Le code est prêt (`api/envoyer.js`, `envoyer.html`) ; il reste à faire ces étapes, une seule fois.

### 1. Compte Meta
1. Créez un compte sur <https://developers.facebook.com> et une **app** de type « Business ».
2. Ajoutez le produit **WhatsApp**.
3. Associez (ou créez) un compte **Meta Business**, puis ajoutez un **numéro d'envoi**. Ce sera l'expéditeur affiché aux invités. Ce numéro ne doit pas déjà être utilisé dans l'application WhatsApp classique.
4. Notez le **Phone number ID**.

### 2. Modèle de message (à faire approuver)
Dans *WhatsApp Manager → Modèles de messages → Créer* :
- Nom : `invitation_mariage` · Langue : **Français** · Catégorie : **Marketing** (ou Utilitaire)
- Corps du message (`{{1}}` = nom de l'invité, `{{2}}` = lien du site) :

```
Bonjour {{1}},

Les familles Samon Gani Toni / Sanni et Koulodi Affoukpatché / Kossi Ahokpè ont le bonheur de vous faire part du mariage de leurs enfants.

💍 *Isabelle & Robert*

Vous êtes cordialement invité(e) à la célébration religieuse de leur mariage :
📅 Samedi 12 décembre 2026 à 10h00
⛪ Église UEEB Antioche, Abomey-Calavi

Ouvrez votre invitation, retrouvez l'itinéraire et confirmez votre présence ici :
{{2}}

Soyez abondamment béni !
```

Meta valide généralement en quelques minutes à quelques heures. Si vous modifiez ce texte, ajustez-le avant de le soumettre : un modèle approuvé ne se modifie plus (il faut en créer un nouveau, puis changer `WHATSAPP_TEMPLATE`).

### 3. Jeton d'accès permanent
Dans *Paramètres de l'entreprise → Utilisateurs système* : créez un utilisateur système, donnez-lui accès à l'app et au compte WhatsApp, puis générez un jeton avec les permissions `whatsapp_business_messaging` et `whatsapp_business_management`. (Le jeton temporaire de 24 h sert seulement aux tests.)

### 4. Variables sur Vercel
*Projet Vercel → Settings → Environment Variables*, puis **Redeploy** :

| Variable | Valeur |
|---|---|
| `WHATSAPP_TOKEN` | le jeton permanent |
| `WHATSAPP_PHONE_NUMBER_ID` | l'identifiant du numéro d'envoi |
| `WHATSAPP_TEMPLATE` | `invitation_mariage` |
| `ENVOI_MOT_DE_PASSE` | un mot de passe de votre choix, à donner à la personne qui envoie |
| `WHATSAPP_LANG` | *(facultatif)* `fr` par défaut |
| `SITE_URL` | *(facultatif)* adresse du site mise dans le message ; par défaut, celle du site déployé |

**Ne mettez jamais le jeton dans le code ni sur GitHub.**

## Bon à savoir
- Numéros du Bénin : `01 94 13 31 42`, `0194133142` ou `+229 01 94 13 31 42` sont tous acceptés. Les numéros étrangers s'écrivent avec `+` et l'indicatif (`+33 6 12 34 56 78`).
- L'historique affiché sur `envoyer.html` est gardé **dans le navigateur de l'appareil utilisé** seulement.
- Le statut réel de livraison (reçu/lu) n'est pas suivi ici : un message accepté par WhatsApp peut quand même échouer si le numéro n'a pas WhatsApp.
- Meta facture chaque conversation lancée par l'entreprise (tarif par pays) ; vérifiez la grille tarifaire pour le Bénin.
- Les invités peuvent répondre au message ; cela arrive sur le numéro d'envoi (à lire dans WhatsApp Manager ou l'app WhatsApp Business).
