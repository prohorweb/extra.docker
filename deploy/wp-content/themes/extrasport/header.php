<?php
/**
 * Theme header — document shell + navigation
 *
 * @package ExtraSport
 */

$club  = extrasport_get_club();
$brand = extrasport_get_brand();
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?> style="--color-brand-primary: <?php echo esc_attr( $brand['primary'] ); ?>; --color-brand-accent: <?php echo esc_attr( $brand['accent'] ); ?>;">
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<style id="extrasport-critical-layout">
		html {
			max-width: 100%;
			overflow-y: scroll;
			scrollbar-gutter: stable;
			scrollbar-width: auto;
			scrollbar-color: var(--color-brand-primary, #ff6600) #080809;
		}
		html::-webkit-scrollbar {
			width: 14px;
			background: #080809;
		}
		html::-webkit-scrollbar-track {
			background: #080809;
		}
		html::-webkit-scrollbar-thumb {
			background-color: var(--color-brand-primary, #ff6600);
			border-radius: 8px;
			border: 3px solid #080809;
		}
		html::-webkit-scrollbar-button {
			display: none;
			width: 0;
			height: 0;
		}
		html::-webkit-scrollbar-corner {
			background: #080809;
		}
		body { max-width: 100%; }
		.site-header--overlay {
			position: fixed;
			top: 0;
			right: 0;
			left: 0;
		}
		.masthead,
		.carousel--hero,
		.carousel-track,
		.carousel-slide,
		.page-section {
			max-width: 100%;
		}
		.masthead,
		.carousel--hero,
		.carousel-slide,
		.page-section {
			overflow: hidden;
		}
		.carousel-slide { width: 100%; }
		.carousel-slide__media,
		.page-section video,
		.carousel--hero img {
			max-width: 100%;
		}
		.carousel-slide__media {
			display: block;
			width: 100%;
		}
		.carousel--hero.hidden,
		.page-section video.hidden {
			display: none;
		}
		@media (min-width: 768px) {
			.carousel--hero.hidden.md\:block,
			.page-section video.hidden.md\:block {
				display: block;
			}
			.carousel--hero.md\:hidden,
			.page-section video.md\:hidden {
				display: none;
			}
		}
	</style>
	<?php wp_head(); ?>
</head>
<body id="page-top" <?php body_class( array_filter( array( is_front_page() && ! extrasport_is_custom_shell_page() ? 'is-front-page' : '', is_post_type_archive( 'service' ) ? 'is-services-archive' : '', extrasport_is_card_type_page() ? 'is-cards-page' : '', extrasport_is_legal_page() ? 'is-legal-page' : '', extrasport_is_about_page() ? 'is-about-page' : '' ) ) ); ?>>
<?php wp_body_open(); ?>

<?php get_template_part( 'layouts/header' ); ?>

<main id="main" class="site-main">
