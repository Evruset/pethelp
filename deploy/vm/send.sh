#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ $RELEASE =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]
[[ $VM_HOST =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ && $VM_USER =~ ^[a-z_][a-z0-9_-]*$ ]]
keydir=$(mktemp -d)
trap 'rm -f "$keydir/key" "$keydir/hosts"; rmdir "$keydir"' EXIT
printf '%s\n' "$VM_KEY" > "$keydir/key"
printf '%s\n' "$VM_KNOWN_HOSTS" > "$keydir/hosts"
unset VM_KEY VM_KNOWN_HOSTS
# The release identifier is validated before passing it to the remote shell.
ssh -T -F /dev/null -i "$keydir/key" -o IdentitiesOnly=yes -o BatchMode=yes \
  -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$keydir/hosts" \
  -o GlobalKnownHostsFile=/dev/null -o ConnectTimeout=20 "$VM_USER@$VM_HOST" \
  "set -eu
   umask 077
   cd /srv/vethelp
   test -s vm.env
   exec 9>deploy.lock
   flock -n 9
   mkdir -p releases
   mkdir releases/$RELEASE
   cd releases/$RELEASE
   tar -xzf -
   chmod 644 init.sql
   docker load -i images.tar
   rm images.tar
   bash rollout.sh" < release.tar.gz
