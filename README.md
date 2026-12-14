# Dernier Rappel — version autonome (multijoueur sans compte Claude)

Jeu d'horreur 3D dans un navigateur. Jusqu'à 8 joueurs par partie, avec un code à 4 caractères.
Il suffit que **le serveur** soit en ligne : les joueurs n'ont besoin que d'un navigateur (PC, souris + clavier).

## Contenu
- `server.js` : serveur Node.js (fichiers du jeu + salles temps réel en WebSocket)
- `public/` : le jeu (`index.html`, `net.js`) et les modèles 3D (`models/*.glb`)
- `package.json`, `render.yaml` : pour installer et héberger

## 1. Tester chez toi (2 minutes)
1. Installe Node.js 18 ou plus : https://nodejs.org
2. Dans ce dossier :
   ```
   npm install
   npm start
   ```
3. Ouvre http://localhost:3000 — ne double-clique pas sur `index.html` : le jeu a besoin du serveur.
4. Pour tester le multi : ouvre deux onglets. Dans l'un : Multijoueur → Créer une partie. Dans l'autre : Rejoindre avec le code.

## 2. Mettre en ligne gratuitement (exemple : Render)
1. Crée un compte sur https://github.com et un dépôt, puis envoie-y tout ce dossier (sans `node_modules`).
2. Crée un compte sur https://render.com → **New +** → **Web Service** → choisis ton dépôt.
3. Réglages : Runtime **Node**, Build Command `npm install`, Start Command `npm start`, plan **Free**
   (ou utilise « New + » → « Blueprint » : le fichier `render.yaml` remplit tout).
4. Au bout d'une minute, Render te donne une adresse `https://xxx.onrender.com`. Envoie-la à tes amis.
   Le WebSocket passe automatiquement en `wss://`, rien à configurer.

Notes sur l'offre gratuite de Render :
- Le serveur s'endort après ~15 minutes sans visite : le premier chargement peut prendre 30 à 60 secondes.
- Les modèles 3D pèsent ~28 Mo : le premier chargement est un peu long, ensuite le navigateur les garde.

Autres hébergeurs possibles (Node + WebSocket) : Railway, Fly.io, Koyeb, ou un petit VPS.

## 3. Jouer avec des amis sans rien héberger
Lance `npm start` chez toi puis expose le port avec un tunnel, par exemple :
`npx cloudflared tunnel --url http://localhost:3000` (ou ngrok). Donne l'adresse affichée à tes amis.

## Multijoueur : comment ça marche
- **Créer une partie** : tu deviens l'hôte, tu reçois un code. Tu choisis le niveau et tu lances pour tous.
- **Rejoindre une partie** : on entre le code. Partie pleine à 8 joueurs.
- L'hôte contrôle les monstres pour tout le monde. Si l'hôte quitte, un autre joueur prend le relais.
- Le serveur ne garde rien : il relaie seulement les positions entre joueurs. Pas de compte, pas de base de données.

## Limites connues
- Pas de reconnexion automatique : si la connexion coupe, recharge la page.
- Aucune protection contre la triche ou les intrus : n'importe qui avec le code peut entrer.
- Le jeu n'a pas été testé sur mobile (clavier + souris nécessaires).
