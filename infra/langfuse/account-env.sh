#!/bin/bash
# Set HOME, USER and LOGNAME from the account record of the account that runs the script.
#
# up.sh, down.sh and status.sh load this file from their own folder, after they have started again
# in an empty environment and set their PATH. It runs with their rights, so an installed copy needs
# the same owner and rights as theirs.

# Home folder from the account record of the account running this script, never from $HOME.
account_home() {
  local home_dir=""
  if [ -x /usr/bin/dscl ]; then
    home_dir=$(/usr/bin/dscl . -read "/Users/$1" NFSHomeDirectory | /usr/bin/sed -n 's/^NFSHomeDirectory: //p')
  else
    home_dir=$(/usr/bin/getent passwd "$1" | /usr/bin/cut -d: -f6)
  fi
  if [ -z "$home_dir" ] || [ ! -d "$home_dir" ]; then
    echo "ERROR: no home folder for account $1 in the account record" >&2
    exit 1
  fi
  printf '%s\n' "$home_dir"
}
LF_USER=$(/usr/bin/id -un)
HOME=$(account_home "$LF_USER")
USER=$LF_USER
LOGNAME=$LF_USER
export HOME USER LOGNAME
