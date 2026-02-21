const video = document.getElementById('videoCurso');
const cuestionario = document.getElementById('cuestionario');
const btnEnviar = document.getElementById('btnEnviar');

//Función para poner un momento concreto del vídeo
function irATiempo(segundos) {
    video.currentTime = segundos;
    video.play();
}

//Detectar cuando acaba el vídeo 
video.addEventListener('ended', () => {
    cuestionario.classList.remove('oculto');
    cuestionario.scrollIntoView({ behavior: 'smooth' });
    console.log("Vídeo finalizado: Mostrando evaluación.");
});

// Cuestionario
btnEnviar.addEventListener('click', () => {
    const respuestas = document.getElementsByName('p1');
    let seleccionada = false;

    for(const r of respuestas) {
        if(r.checked) {
            seleccionada = true;
            alert("Respuesta recibida. ¡Buen trabajo en la lección!");
            cuestionario.classList.add('oculto'); // Lo ocultamos tras responder
            break;
        }
    }

    if(!seleccionada) {
        alert("Por favor, selecciona una respuesta antes de enviar.");
    }
});
