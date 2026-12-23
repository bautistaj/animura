# Deploy automático

Cada merge a `main` → CI (build, tests, imagen) → `ssh deploy@VPS` → `/usr/local/bin/animura-deploy`
(`git pull --ff-only` + `docker compose up -d --build` en `/home/persist/persist/animura`).

Mismo esquema que thot-deploy: usuario `deploy` sin privilegios, llave con **comando forzado**
en `authorized_keys` y `sudo` solo para ese script.

## GitHub (bautistaj/animura)

| Tipo | Nombre | Valor |
|---|---|---|
| Variable | `DEPLOY_ENABLED` | `true` (sin ella el job se salta) |
| Secret | `DEPLOY_SSH_HOST` | IP del VPS |
| Secret | `DEPLOY_SSH_USER` | `deploy` |
| Secret | `DEPLOY_SSH_KEY` | llave privada `~/.ssh/animura_deploy` |
| Secret | `DEPLOY_SSH_KNOWN_HOSTS` | `ssh-keyscan -t ed25519 <IP>` (huella `SHA256:f8GyS8lgEdispCKmH4oo1/oo8Wm5H0O6gIvLuKOy6Xc`) |

## VPS (una sola vez, como `persist`)

```bash
cd ~/persist/animura && git pull --ff-only
sudo install -o root -g root -m 755 scripts/vps/animura-deploy /usr/local/bin/animura-deploy
printf 'DEPLOY_DIR=%s\nREPO_OWNER=persist\n' "$(realpath .)" | sudo tee /etc/animura-deploy.conf
echo 'deploy ALL=(root) NOPASSWD: /usr/local/bin/animura-deploy' | sudo tee /etc/sudoers.d/animura-deploy
sudo chmod 440 /etc/sudoers.d/animura-deploy && sudo visudo -cf /etc/sudoers.d/animura-deploy
echo 'command="/usr/local/bin/animura-deploy",restrict <contenido de ~/.ssh/animura_deploy.pub>' \
  | sudo tee -a /home/deploy/.ssh/authorized_keys
```

Si cambia `scripts/vps/animura-deploy`, repetir el `install` (corre la copia de `/usr/local/bin`).

Prueba desde la Mac: `ssh -i ~/.ssh/animura_deploy deploy@<IP>` → debe desplegar y terminar en `==> listo`.

Deploy manual o rollback en el VPS: `sudo animura-deploy` (o `git checkout <sha>` + `docker compose up -d --build`).
