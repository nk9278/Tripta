<?php
// Copy this file to config.local.php and fill in the values from Hostinger hPanel > Databases.
// config.local.php is never committed and is blocked from the web by .htaccess.
return [
    'db_host' => 'localhost',
    'db_name' => 'u123456789_tripta',
    'db_user' => 'u123456789_tripta',
    'db_pass' => 'CHANGE_ME',
    'db_port' => 3306,
    'site_url' => 'https://yourdomain.com',   // used for emails and absolute links
    'allowed_origins' => [],                  // extra origins that may call the API (e.g. a dev server)
    'setup_key' => 'CHANGE_ME_TO_A_LONG_RANDOM_STRING', // needed once, to create the first owner account
    'debug' => false,                         // true shows error details in API responses
];
