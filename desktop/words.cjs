// The few things the window itself has to say, in the player's language. The game has its own words
const W = {
  en: ['Wolfnote could not start', 'Wolfnote keeps stopping.', 'Your save is safe. A newer graphics driver often helps.', 'What went wrong is written here:', 'Close the game', 'Show me the file'],
  de: ['Wolfnote konnte nicht starten', 'Wolfnote stürzt immer wieder ab.', 'Dein Spielstand ist sicher. Ein neuerer Grafiktreiber hilft oft.', 'Was schiefging, steht hier:', 'Spiel schließen', 'Datei zeigen'],
  es: ['Wolfnote no ha podido arrancar', 'Wolfnote se cierra una y otra vez.', 'Tu partida está a salvo. Un controlador gráfico más nuevo suele ayudar.', 'Lo que ha fallado está escrito aquí:', 'Cerrar el juego', 'Ver el archivo'],
  fr: ['Wolfnote n’a pas pu démarrer', 'Wolfnote s’arrête sans cesse.', 'Ta sauvegarde est intacte. Un pilote graphique plus récent aide souvent.', 'Ce qui a mal tourné est écrit ici :', 'Fermer le jeu', 'Montrer le fichier'],
  pt: ['O Wolfnote não conseguiu abrir', 'O Wolfnote está sempre fechando.', 'Seu jogo salvo está seguro. Um driver de vídeo mais novo costuma ajudar.', 'O que deu errado está escrito aqui:', 'Fechar o jogo', 'Mostrar o arquivo'],
};
module.exports = (l) => W[String(l || 'en').slice(0, 2).toLowerCase()] || W.en;
