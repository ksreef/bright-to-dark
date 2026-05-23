class Platformer extends Phaser.Scene {
    constructor() {
        super("SpawnofShadows");
    }

    init() {
        // variables and settings
        this.ACCELERATION = 400;
        this.DRAG = 500;    // DRAG < ACCELERATION = icy slide
        this.physics.world.gravity.y = 1500;
        this.JUMP_VELOCITY = -500;
        this.PARTICLE_VELOCITY = 50;
        this.SCALE = 2.0;

        //map 1 diamonds:
        this.diamondsCollected = 0;
        this.canDoubleJump = false;
        this.hasDoubleJumped = false;

        //dashing
        this.canDash = false;
        this.isDashing = false;

        //start screen
        this.gameStarted = false;
        this.gameOver = false;

        //end game collectible
        this.finalCollected = 0;
        this.totalFinalCollectibles = 5;
        this.ascended = false;
    }

    preload() {
        this.load.image("movingPlatform", "./assets/tile_0010.png");
        this.load.audio("phasejump", "./assets/phaseJump1.ogg");
        this.load.audio("zap", "./assets/zap1.ogg");
    }

    create() {
        this.map = this.add.tilemap("platformer-level-1");

        this.physics.world.setBounds(
            0,
            0,
            this.map.widthInPixels,
            this.map.heightInPixels
        );

        this.tileset = this.map.addTilesetImage("kenny_tilemap_packed", "tilemap_tiles");
        this.monoTiles = this.map.addTilesetImage("black and white 1", "mono_tiles");

        // Create a layer
        this.skyLayer = this.map.createLayer("sky", [this.tileset, this.monoTiles], 0, 0);
        this.diamonds = this.map.createLayer("map1 diamonds", [this.tileset, this.monoTiles], 0, 0);
        this.uncollidableObjects = this.map.createLayer("uncollidable objects", [this.tileset, this.monoTiles], 0, 0);
        this.tilesLayer = this.map.createLayer("platform1", [this.tileset, this.monoTiles], 0, 0);
        this.dasher = this.map.createLayer("dashpad", [this.tileset, this.monoTiles], 0, 0);
        this.movable = this.map.createLayer("moving platform", [this.tileset, this.monoTiles], 0, 0);
        this.lastCollect = this.map.createLayer("collect", [this.tileset, this.monoTiles], 0, 0);
        this.killObject = this.map.createLayer("kill", [this.tileset, this.monoTiles], 0, 0);

        this.jumpSound = this.sound.add("phasejump");
        this.collectSound = this.sound.add("zap");

        //moving platform
        this.movingPlatforms = this.physics.add.group({
            immovable: true,
            allowGravity: false
        });

        this.movable.forEachTile(tile => {
            if (tile.index !== -1) {
                let worldX = tile.getCenterX();
                let worldY = tile.getCenterY();

                let platform = this.physics.add.image(worldX, worldY, "movingPlatform");
                platform.setImmovable(true);
                platform.body.allowGravity = false;

                this.movingPlatforms.add(platform);

                this.tweens.add({
                    targets: platform,
                    x: worldX + 55,
                    duration: 1200,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                    onUpdate: () => {
                        platform.body.reset(platform.x, platform.y);
                    }
                });

                this.movable.removeTileAt(tile.x, tile.y);
            }
        });

        //dash
        this.qKey = this.input.keyboard.addKey('Q');

        //map 1 diamonds
        this.diamondTiles = [];
        this.diamonds.forEachTile(tile => {
            if(tile.index !== -1) {
                this.diamondTiles.push(tile);
            }
        });

        // Make it collidable
        this.tilesLayer.setCollisionByProperty({
            collides: true
        });

        this.killObject.setCollisionByExclusion([-1]);

        
        //final collectibles
        this.finalTiles = [];

        if (this.lastCollect) {
            this.lastCollect.forEachTile(tile => {

                if(tile.index !== -1) {
                    this.finalTiles.push(tile);
                }
            });
        } 
        
        this.coins = this.map.createFromObjects("Objects", {
            name: "coin",
            key: "tilemap_sheet",
            frame: 151
        }); 

        //player avatar
        my.sprite.player = this.physics.add.sprite(30, 345, "platformer_characters", "tile_0000.png");
        my.sprite.player.setCollideWorldBounds(true);

        this.physics.add.collider(my.sprite.player, this.movingPlatforms, (player, platform) => {
            if (player.body.blocked.down) {
                this.onPlatform = true;
            }
        });


        // dash trigger
        this.dasher.setCollisionByExclusion([-1]);

        this.physics.add.collider(my.sprite.player, this.dasher, () => {

            if(!this.canDash) {

                this.canDash = true;
                console.log("DASH UNLOCKED");

                this.dasher.forEachTile(tile => {
                    if(tile.index !== -1) {
                        this.dasher.removeTileAt(tile.x, tile.y);
                    }
                });
            }
        });

        

        // Enable collision handling
        this.physics.add.collider(my.sprite.player, this.tilesLayer);


        this.physics.add.collider(my.sprite.player, this.killObject, () => {
            //win screen
            if(this.finalCollected >= this.totalFinalCollectibles) {
                this.ascended = true;

                this.physics.pause();

                my.sprite.player.setVelocity(0, 0);
                my.sprite.player.body.enable = false;

                this.endScreen.setVisible(true);
                this.endText.setVisible(true);
                this.restartEndText.setVisible(true);
            }

            else {

                this.gameOver = true;

                my.sprite.player.setVelocity(0, 0);
                my.sprite.player.body.enable = false;

                this.deathScreen.setVisible(true);
                this.deathText.setVisible(true);
                this.continueText.setVisible(true);
            }
        });
        
        

        cursors = this.input.keyboard.createCursorKeys();

        this.rKey = this.input.keyboard.addKey('R');

        // debug key listener (assigned to D key)
        this.input.keyboard.on('keydown-D', () => {
            this.physics.world.drawDebug = this.physics.world.drawDebug ? false : true
            this.physics.world.debugGraphic.clear()
        }, this);

        // TODO: Add movement vfx here
        my.vfx.walking = this.add.particles(0, 0, "kenny-particles", {
            frame: ['spark_01.png', 'spark_03.png'],
            scale: {start: 0.06, end: 0},
            lifespan: 500,
            quantity: 3,
            frequency: 100,
            alpha: {start: 1, end: 0.1}, 
            speedX: { min: -60, max: 60 },
            speedY: { min: -10, max: 10 },
            rotate: { min: 0, max: 360 }
        });

        my.vfx.walking.stop();

        my.vfx.jump = this.add.particles(0, 0, "kenny-particles", {
            frame: ['smoke_01.png'],
            scale: { start: 0.08, end: 0 },
            lifespan: 300,
            quantity: 12,
            speedY: { min: -120, max: -40 },
            speedX: { min: -60, max: 60 },
            alpha: { start: 1, end: 0 },
            gravityY: 200
        });

        my.vfx.jump.stop();
        
        //camera
        this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
        this.cameras.main.startFollow(my.sprite.player, true, 0.25, 0.25); // (target, [,roundPixels][,lerpX][,lerpY])
        this.cameras.main.setDeadzone(50, 50);
        this.cameras.main.setZoom(this.SCALE);

        //start screen
        this.startScreen = this.add.rectangle(
            this.cameras.main.centerX,
            this.cameras.main.centerY,
            this.cameras.main.width,
            this.cameras.main.height,
            0x000000
        )
        .setScrollFactor(0)
        .setDepth(100);

        this.titleText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY - 100,
            "Bright to Dark",
            {
                fontSize: "56px",
                color: "#ffffff",
                fontStyle: "bold"
            }
        )
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(101);

        this.startText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY,
            "START",
            {
                fontSize: "40px",
                color: "#ffffff"
            }
        )
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(101)
        .setInteractive();

        this.startText.on('pointerdown', () => {
            this.gameStarted = true;

            this.startScreen.setVisible(false);
            this.startText.setVisible(false);
            this.titleText.setVisible(false);
        });

        //death screen
        this.deathScreen = this.add.rectangle(
            this.cameras.main.centerX,
            this.cameras.main.centerY,
            this.cameras.main.width,
            this.cameras.main.height,
            0x000000
        )
        .setScrollFactor(0)
        .setDepth(200)
        .setVisible(false);

        this.deathText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY - 40,
            "YOU HAVE DIED",
            {
                fontSize: "36px",
                color: "#ff0000"
            }
        )
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(201)
        .setVisible(false);

        this.continueText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY + 40,
            "CONTINUE",
            {
                fontSize: "28px",
                color: "#ffffff"
            }
        )
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(201)
        .setInteractive()
        .setVisible(false);

        this.continueText.on('pointerdown', () => {
            this.scene.restart();
        });

        
        //end screen
        this.endScreen = this.add.rectangle(
            this.cameras.main.centerX,
            this.cameras.main.centerY,
            this.cameras.main.width,
            this.cameras.main.height,
            0x000000
        )
        .setScrollFactor(0)
        .setDepth(300)
        .setVisible(false);

        this.endText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY - 40,
            "You've Ascended.",
            {
                fontSize: "42px",
                color: "#ffffff",
                fontStyle: "bold"
            }
        )
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(301)
        .setVisible(false);

        this.restartEndText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY + 40,
            "Restart Game",
            {
                fontSize: "28px",
                color: "#ffffff"
            }
        )
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(301)
        .setInteractive()
        .setVisible(false);

        this.restartEndText.on('pointerdown', () => {
            this.scene.restart();
        });


    }

    update() {

        if (!this.gameStarted || this.gameOver) {
            return;
        }

        this.onPlatform = false;

        //map 1 diamonds:
        this.diamondTiles.forEach(tile => {
            if(tile.index === -1) return;

            let worldX = (tile.x * this.map.tileWidth) + (this.map.tileWidth / 2);
            let worldY = (tile.y * this.map.tileHeight) + (this.map.tileHeight / 2);

            let dist = Phaser.Math.Distance.Between(
                my.sprite.player.x,
                my.sprite.player.y,
                worldX,
                worldY
            );

            if(dist < 20) {
                this.collectSound.play();
                this.diamonds.removeTileAt(tile.x, tile.y);
                tile.index = -1;
                this.diamondsCollected++;
                console.log("Diamonds:", this.diamondsCollected);

                if(this.diamondsCollected >= 3) {
                    this.canDoubleJump = true;
                    console.log("DOUBLE JUMP UNLOCKED");
                }
            }
        });



        
        if(cursors.left.isDown) {
            my.sprite.player.setAccelerationX(-this.ACCELERATION);
            my.sprite.player.resetFlip();
            my.sprite.player.anims.play('walk', true);
            // TODO: add particle following code here
            my.vfx.walking.startFollow(my.sprite.player, my.sprite.player.displayWidth/2-10, my.sprite.player.displayHeight/2-5, false);

            my.vfx.walking.setParticleSpeed(40, 0);

            if (my.sprite.player.body.blocked.down) {

                my.vfx.walking.start();

            }

        } else if(cursors.right.isDown) {
            my.sprite.player.setAccelerationX(this.ACCELERATION);
            my.sprite.player.setFlip(true, false);
            my.sprite.player.anims.play('walk', true);
            // TODO: add particle following code here
            my.vfx.walking.startFollow(my.sprite.player, -my.sprite.player.displayWidth/2+10, my.sprite.player.displayHeight/2-5, false);
            my.vfx.walking.setParticleSpeed(-40, 0);
            if (my.sprite.player.body.blocked.down) {
                my.vfx.walking.start();
            }

        } else {
            // Set acceleration to 0 and have DRAG take over
            my.sprite.player.setAccelerationX(0);
            my.sprite.player.setDragX(this.DRAG);
            my.sprite.player.anims.play('idle');
            // TODO: have the vfx stop playing
            my.vfx.walking.stop();
        }

        // player jump
        // note that we need body.blocked rather than body.touching b/c the former applies to tilemap tiles and the latter to the "ground"
        if(!my.sprite.player.body.blocked.down) {
            my.sprite.player.anims.play('jump');
        }

        if (Phaser.Input.Keyboard.JustDown(cursors.up)) {

            if (
                my.sprite.player.body.blocked.down ||
                this.onPlatform
            ) {
                my.sprite.player.body.allowGravity = true;
                my.sprite.player.setVelocityY(this.JUMP_VELOCITY);

                this.jumpSound.play();

                my.vfx.jump.emitParticleAt(
                    my.sprite.player.x,
                    my.sprite.player.body.bottom
                );

                this.hasDoubleJumped = false;
            }

            else if (this.canDoubleJump && !this.hasDoubleJumped) {

                my.sprite.player.setVelocityY(this.JUMP_VELOCITY);

                this.jumpSound.play();

                my.vfx.jump.emitParticleAt(
                    my.sprite.player.x,
                    my.sprite.player.body.bottom
                );

                this.hasDoubleJumped = true;
            }
        }

        if(Phaser.Input.Keyboard.JustDown(this.rKey)) { 
            this.scene.restart();
        }

        // player dash
        if(Phaser.Input.Keyboard.JustDown(this.qKey) && this.canDash && !this.isDashing) {
            this.isDashing = true;
            let dashSpeed = 400;

            my.sprite.player.body.allowGravity = false;
            my.sprite.player.setVelocityY(0);

            if(my.sprite.player.flipX) {
                my.sprite.player.setVelocityX(dashSpeed);
            } else {
                my.sprite.player.setVelocityX(-dashSpeed);
            }

            this.time.delayedCall(150, () => {
                this.isDashing = false;

                my.sprite.player.body.allowGravity = true;
            });
        }



        //final collectibles 
        this.finalTiles.forEach(tile => {
            if(tile.index === -1) return;

            let worldX = tile.getCenterX();
            let worldY = tile.getCenterY();

            let dist = Phaser.Math.Distance.Between(
                my.sprite.player.x,
                my.sprite.player.y,
                worldX,
                worldY
            );

            if(dist < 20) {

                this.collectSound.play();

                this.lastCollect.removeTileAt(tile.x, tile.y);

                tile.index = -1;

                this.finalCollected++;

                console.log("Final Collected:", this.finalCollected);

            }
        }); 
        
    }
}