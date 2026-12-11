// Seed rounds for "What's Missing?". null = hidden term. Applied by ensureSeed() when the game has no questions yet.
export const WHATS_MISSING = [
  { prompt: 'From source code to a running app', sequence: ['Dockerfile', null, 'Container'], answers: ['Image'], choices: ['Image', 'Volume', 'Registry', 'Network'],
    explanation: 'A Dockerfile is built into an image, and running an image creates a container.' },
  { prompt: 'Basic container lifecycle', sequence: ['docker pull', 'docker run', null, 'docker rm'], answers: ['docker stop'], choices: ['docker stop', 'docker build', 'docker push', 'docker tag'],
    explanation: 'You stop a running container before removing it with docker rm.' },
  { prompt: 'Shipping an image to a registry', sequence: ['docker build', 'docker tag', null, 'docker pull'], answers: ['docker push'], choices: ['docker push', 'docker run', 'docker stop', 'docker exec'],
    explanation: 'After tagging, docker push uploads the image so others can docker pull it.' },
  { prompt: 'Built-in network drivers', sequence: ['Bridge', null, 'None', null, 'Macvlan'], answers: ['Host', 'Overlay'], choices: ['Host', 'Overlay', 'Volume', 'Compose'],
    explanation: 'Docker network drivers include bridge, host, none, overlay and macvlan.' },
  { prompt: 'Typical Dockerfile order', sequence: ['FROM', 'WORKDIR', 'COPY', null, 'EXPOSE', null], answers: ['RUN', 'CMD'], choices: ['RUN', 'CMD', 'PULL', 'MOUNT'],
    explanation: 'RUN installs dependencies at build time; CMD sets the default command when the container starts.' },
  { prompt: 'Running a multi-container app', sequence: ['docker compose up', 'docker compose ps', null, 'docker compose down'], answers: ['docker compose logs'], choices: ['docker compose logs', 'docker swarm init', 'docker volume create', 'docker network prune'],
    explanation: 'docker compose logs lets you inspect output from the running services before you tear them down.' },
  { prompt: 'Reaching a web server from outside', sequence: ['Browser', 'Host port 8080', null, 'Nginx'], answers: ['Container port 80'], choices: ['Container port 80', 'Docker volume', 'Docker image', 'Registry'],
    explanation: 'Port mapping (-p 8080:80) forwards traffic from the host port to the container port.' },
  { prompt: 'Debugging a misbehaving container', sequence: ['docker ps', null, 'docker exec'], answers: ['docker logs'], choices: ['docker logs', 'docker push', 'docker build', 'docker tag'],
    explanation: 'Check docker logs first; use docker exec to get a shell inside if you need to dig deeper.' },
]
