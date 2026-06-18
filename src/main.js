import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Cena
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x222222);

// Câmera
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(5, 4, 8);
camera.lookAt(0, 0, 0);

// Renderizador
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true; // para sombras (opcional)
document.body.appendChild(renderer.domElement);

// Controles de órbita
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2;
controls.update();     

// Iluminação
// -Luz ambiente
const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
scene.add(ambientLight);

// -Luz direcional para sombras
const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(5, 10, 7);
dirLight.castShadow = true;
scene.add(dirLight);

// -Luz de preenchimento
const fillLight = new THREE.PointLight(0x4466ff, 0.3);
fillLight.position.set(-3, 1, 4);
scene.add(fillLight);


// Responsividade
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Objetos
// -Teste
/* const testCube = new THREE.Mesh(
  new THREE.BoxGeometry(0.5, 0.5, 0.5),
  new THREE.MeshStandardMaterial({ color: 0xffaa00, roughness: 0.3, metalness: 0.1 })
);
testCube.position.set(0, 0.25, 0);
scene.add(testCube); */

// -Real
let modeloX = null;
let modeloO = null;
let tabuleiroModelo = null;
let modelosCarregados = false; // espera tudo carregar antes de permitir acesso

// --Carregamento dos objetos e texturas
const loader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();

// ---Função que retorna uma Promise e só resolve quando TODOS os modelos estiverem prontos
function carregarModelos() {
    return new Promise((resolve, reject) => {
        let carregados = 0;
        const total = 3;

        // Função auxiliar para contar quantos já terminaram
        const verificarConclusao = () => {
            carregados++;
            if (carregados === total) {
                console.log('Todos os modelos carregados com sucesso!');
                modelosCarregados = true;
                resolve();
            }
        };

        // 1. Carregar o Tabuleiro
        loader.load(
            'models/Board.glb', // caminho do seu arquivo (ajuste se estiver em outra pasta)
            (gltf) => {
                tabuleiroModelo = gltf.scene;
                // Texturas
                const woodTexture = textureLoader.load('textures/Wood026_2K-JPG_Color.jpg');
                woodTexture.wrapS = THREE.RepeatWrapping;
                woodTexture.wrapT = THREE.RepeatWrapping;
                woodTexture.repeat.set(1, 1);

                tabuleiroModelo.traverse((child) => {
                    if (child.isMesh) {
                        child.material = new THREE.MeshStandardMaterial({
                            map: woodTexture,          
                            roughness: 0.7,            
                            metalness: 0.0,            
                            // BumpMap para dar relevo 3D:
                            bumpMap: textureLoader.load('textures/Wood026_2K-JPG_Roughness.jpg'),
                            bumpScale: 0.05,
                        });
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });
                // Adiciona o tabuleiro diretamente na cena
                scene.add(tabuleiroModelo);
                console.log('Tabuleiro carregado');
                verificarConclusao();
            },
            undefined,
            (erro) => {
                console.error('Erro ao carregar o tabuleiro:', erro);
                reject(erro);
            }
        );

        // 2. Carregar a peça X (template)
        loader.load(
            'models/X.glb',
            (gltf) => {
                modeloX = gltf.scene;
                // Ajustes iniciais no template (escala, rotação, etc)
                modeloX.scale.set(0.8, 0.8, 0.8);
                // Não adicionamos ele na cena ainda, só guardamos como molde
                console.log('Peça X carregada');
                verificarConclusao();
            },
            undefined,
            (erro) => {
                console.error('Erro ao carregar a peça X:', erro);
                reject(erro);
            }
        );

        // 3. Carregar a peça O (template)
        loader.load(
            'models/O.glb',
            (gltf) => {
                modeloO = gltf.scene;
                modeloO.scale.set(0.8, 0.8, 0.8);
                console.log('Peça O carregada');
                verificarConclusao();
            },
            undefined,
            (erro) => {
                console.error('Erro ao carregar a peça O:', erro);
                reject(erro);
            }
        );
    });
}

// --Instanciamento
function criarPeca(tipo, posX, posZ) {
    // Verifica se os modelos já foram carregados
    if (!modelosCarregados) {
        console.warn('Modelos ainda não carregados!');
        return null;
    }

    // Seleciona o template certo
    let template = null;
    if (tipo === 'X') {
        template = modeloX;
    } else if (tipo === 'O') {
        template = modeloO;
    } else {
        console.error('Tipo inválido. Use "X" ou "O"');
        return null;
    }

    if (!template) {
        console.error('Template não encontrado para:', tipo);
        return null;
    }

    // CLONE: cria uma cópia independente do template
    const peca = template.clone();

    // Cores
    const corX = 0xff4444; // vermelho
    const corO = 0x44aaff; // azul claro
    const cor = (tipo === 'X') ? corX : corO;


    // Posiciona a peça no tabuleiro    
    const alturaPeca = 0.07;
    peca.position.set(posX, alturaPeca, posZ);

    // Sombras
    peca.traverse((child) => {
        if (child.isMesh) {
            child.material = new THREE.MeshStandardMaterial({
                color: cor,
                roughness: 0.6,
                metalness: 0.05,
            });
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });

    // Adiciona a cópia na cena
    scene.add(peca);
    pecasEmCena.push(peca);

    console.log(`Peça ${tipo} colocada em (${posX}, ${alturaPeca}, ${posZ})`);
    return peca;
}


// O Jogo
// -Interações
const cellMeshes = [];
const cellPositions = [];
const spacing = 2.2; 
const offset = spacing; 
const pecasEmCena = [];

// Cria a grid
for (let linha = 0; linha < 3; linha++) {
    for (let coluna = 0; coluna < 3; coluna++) {
        // Calcula a posição no mundo 3D
        const posX = (linha - 1) * spacing;
        const posZ = (coluna - 1) * spacing;
        
        const geometry = new THREE.PlaneGeometry(2, 2); 
        const material = new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0.1,       // Quase invisível
            side: THREE.DoubleSide,
            depthWrite: false,  
        });
        const mesh = new THREE.Mesh(geometry, material);
        
        // Posiciona exatamente sobre a superfície do tabuleiro
        const alturaSuperficie = -0.15; 
        mesh.position.set(posX, alturaSuperficie, posZ);
        mesh.rotation.x = -Math.PI / 2; // Deita o plano (horizontal)
        
        // Guarda a linha e coluna nos metadados do objeto
        mesh.userData = { linha, coluna };
        
        // Adiciona à cena e guarda no array
        scene.add(mesh);
        cellMeshes.push(mesh);
        cellPositions.push({ x: posX, z: posZ });
    }
}
console.log('9 zonas de clique criadas');


// -Controles
// Previne o menu de contexto ao clicar com botão direito
renderer.domElement.addEventListener('contextmenu', (event) => {
    event.preventDefault();
});

// Clique com botão ESQUERDO (vai colocar 'O')
renderer.domElement.addEventListener('click', (event) => {
    processarClique(event, 'left');
});

// Clique com botão DIREITO (vai colocar 'X')
renderer.domElement.addEventListener('mousedown', (event) => {
    if (event.button === 2) { // Botão direito
        processarClique(event, 'right');
    }
});

// -Dinamicas
const tabuleiroLogico = Array(3).fill().map(() => Array(3).fill(null));
let gameOver = false;

function iniciarJogo() {
    console.log('Jogo iniciado! Clique nos quadrados para jogar.');
    alert('Jogo iniciado! Clique nos quadrados para jogar.');
}

function verificarVitoria(jogador) {
    // Combinações vencedoras (linhas, colunas, diagonais)
    const combinacoes = [
        // Linhas
        [[0,0], [0,1], [0,2]],
        [[1,0], [1,1], [1,2]],
        [[2,0], [2,1], [2,2]],
        // Colunas
        [[0,0], [1,0], [2,0]],
        [[0,1], [1,1], [2,1]],
        [[0,2], [1,2], [2,2]],
        // Diagonais
        [[0,0], [1,1], [2,2]],
        [[0,2], [1,1], [2,0]]
    ];

    return combinacoes.some(combo => {
        return combo.every(([linha, coluna]) => {
            return tabuleiroLogico[linha][coluna] === jogador;
        });
    });
}

function verificarEmpate() {
    // Empate se todas as células estiverem preenchidas e ninguém venceu
    for (let linha = 0; linha < 3; linha++) {
        for (let coluna = 0; coluna < 3; coluna++) {
            if (tabuleiroLogico[linha][coluna] === null) {
                return false; // Ainda há células vazias
            }
        }
    }
    return true; // Todas preenchidas => empate
}

// (Opcional) Função para resetar o jogo
function resetarJogo() {
    gameOver = false;
    // Limpa a matriz lógica
    for (let linha = 0; linha < 3; linha++) {
        for (let coluna = 0; coluna < 3; coluna++) {
            tabuleiroLogico[linha][coluna] = null;
        }
    }

    // Remove as peças 3D da cena (preserva o tabuleiro)
    const objetosParaRemover = [];
    pecasEmCena.forEach(peca => {
        scene.remove(peca);
    });
    pecasEmCena.length = 0;

    console.log('Jogo resetado.');
}

function processarClique(event, botao) {
    // Verifica se o jogo já terminou ou se os modelos ainda não carregaram
    if (gameOver) {
        console.log('Jogo já terminou.');
        return;
    }
    if (!modelosCarregados) {
        console.log('Aguarde os modelos carregarem...');
        return;
    }

    // 1. Calcula as coordenadas do mouse em espaço normalizado (-1 a 1)
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );

    // 2. Dispara o Raycaster
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    // 3. Verifica interseção com os quadrados invisíveis
    const intersects = raycaster.intersectObjects(cellMeshes);

    if (intersects.length > 0) {
        // Pega o primeiro quadrado atingido
        const hit = intersects[0].object;
        const { linha, coluna } = hit.userData;

        // 4. Verifica se a célula já está ocupada
        if (tabuleiroLogico[linha][coluna] !== null) {
            console.log(`Célula (${linha}, ${coluna}) já ocupada!`);
            return;
        }

        // 5. Define qual jogador vai jogar (baseado no botão)
        let tipo;
        if (botao === 'left') {
            tipo = 'O';
        } else if (botao === 'right') {
            tipo = 'X';
        } else {
            return; // segurança
        }

        console.log(`Jogada: ${tipo} na posição (${linha}, ${coluna})`);

        // 6. Calcula a posição 3D para colocar a peça
        const posX = (linha - 1) * spacing;
        const posZ = (coluna - 1) * spacing;

        // 7. Coloca a peça 3D na cena
        const peca = criarPeca(tipo, posX, posZ);
        if (!peca) {
            console.error('Falha ao criar a peça!');
            return;
        }

        // 8. Atualiza a matriz lógica do jogo
        tabuleiroLogico[linha][coluna] = tipo;

        // 9. Verifica se alguém ganhou ou se deu empate
        if (verificarVitoria(tipo)) {
            gameOver = true;
            console.log(`Jogador ${tipo} VENCEU!`);
            setTimeout(() => {
                alert(`🏆 Jogador ${tipo} venceu!`);
                resetarJogo();
            }, 300);
        } else if (verificarEmpate()) {
            gameOver = true;
            console.log('Empate!');
            setTimeout(() => {
                alert('🤝 Empate!');
                resetarJogo();
            }, 300);
        }
    } 
}


// Carrega os modelos e depois inicia o jogo
carregarModelos()
    .then(() => {
        iniciarJogo();
    })
    .catch((erro) => {
        console.error('Falha ao carregar os modelos:', erro);
        alert('Erro ao carregar os modelos 3D. Verifique o console.');
    });

// O loop animate() continua rodando normalmente

// Loop de animação
function animate() {
  requestAnimationFrame(animate);
  controls.update(); // se usar damping
  renderer.render(scene, camera);
}
animate();

