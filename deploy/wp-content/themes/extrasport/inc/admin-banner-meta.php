<?php
/**
 * Banner CPT admin fields for homepage slider slides.
 *
 * @package ExtraSport
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Register banner meta box.
 *
 * @return void
 */
function extrasport_register_banner_meta_box() {
	add_meta_box(
		'extrasport_banner_details',
		__( 'Параметры баннера', 'extrasport' ),
		'extrasport_render_banner_meta_box',
		'banner',
		'normal',
		'high'
	);
}
add_action( 'add_meta_boxes', 'extrasport_register_banner_meta_box' );

/**
 * Render banner meta fields.
 *
 * @param WP_Post $post Banner post.
 * @return void
 */
function extrasport_render_banner_meta_box( WP_Post $post ) {
	wp_nonce_field( 'extrasport_banner_meta', 'extrasport_banner_meta_nonce' );

	$template   = (string) get_post_meta( $post->ID, '_banner_template', true );
	$title_1    = (string) get_post_meta( $post->ID, '_banner_title_line_1', true );
	$title_2    = (string) get_post_meta( $post->ID, '_banner_title_line_2', true );
	$subtitle_1 = (string) get_post_meta( $post->ID, '_banner_subtitle_line_1', true );
	$subtitle_2 = (string) get_post_meta( $post->ID, '_banner_subtitle_line_2', true );
	$price      = (string) get_post_meta( $post->ID, '_banner_price', true );
	$cta        = (string) get_post_meta( $post->ID, '_banner_cta', true );
	$link       = (string) get_post_meta( $post->ID, '_banner_link', true );
	$templates  = extrasport_get_hero_banner_templates();
	?>
	<table class="form-table" role="presentation">
		<tr>
			<th scope="row"><label for="banner_template"><?php esc_html_e( 'Макет', 'extrasport' ); ?></label></th>
			<td>
				<select id="banner_template" name="banner_template">
					<option value=""><?php esc_html_e( 'Обычный слайд с картинкой', 'extrasport' ); ?></option>
					<?php foreach ( $templates as $key => $template_data ) : ?>
						<option value="<?php echo esc_attr( $key ); ?>" <?php selected( $template, $key ); ?>>
							<?php echo esc_html( $template_data['label'] ); ?>
						</option>
					<?php endforeach; ?>
				</select>
				<p class="description"><?php esc_html_e( 'Анимированный макет слайдера. Порядок слайдов задаётся полем «Порядок».', 'extrasport' ); ?></p>
			</td>
		</tr>
		<tr>
			<th scope="row"><label for="banner_title_line_1"><?php esc_html_e( 'Заголовок, строка 1', 'extrasport' ); ?></label></th>
			<td><input type="text" class="regular-text" id="banner_title_line_1" name="banner_title_line_1" value="<?php echo esc_attr( $title_1 ); ?>"></td>
		</tr>
		<tr>
			<th scope="row"><label for="banner_title_line_2"><?php esc_html_e( 'Заголовок, строка 2', 'extrasport' ); ?></label></th>
			<td><input type="text" class="regular-text" id="banner_title_line_2" name="banner_title_line_2" value="<?php echo esc_attr( $title_2 ); ?>"></td>
		</tr>
		<tr>
			<th scope="row"><label for="banner_subtitle_line_1"><?php esc_html_e( 'Подзаголовок, строка 1', 'extrasport' ); ?></label></th>
			<td><input type="text" class="regular-text" id="banner_subtitle_line_1" name="banner_subtitle_line_1" value="<?php echo esc_attr( $subtitle_1 ); ?>"></td>
		</tr>
		<tr>
			<th scope="row"><label for="banner_subtitle_line_2"><?php esc_html_e( 'Подзаголовок, строка 2', 'extrasport' ); ?></label></th>
			<td><input type="text" class="regular-text" id="banner_subtitle_line_2" name="banner_subtitle_line_2" value="<?php echo esc_attr( $subtitle_2 ); ?>"></td>
		</tr>
		<tr>
			<th scope="row"><label for="banner_price"><?php esc_html_e( 'Цена', 'extrasport' ); ?></label></th>
			<td>
				<input type="text" class="regular-text" id="banner_price" name="banner_price" value="<?php echo esc_attr( $price ); ?>">
				<p class="description"><?php esc_html_e( 'Без знака рубля, например 8 800.', 'extrasport' ); ?></p>
			</td>
		</tr>
		<tr>
			<th scope="row"><label for="banner_cta"><?php esc_html_e( 'Текст кнопки', 'extrasport' ); ?></label></th>
			<td><input type="text" class="regular-text" id="banner_cta" name="banner_cta" value="<?php echo esc_attr( $cta ); ?>"></td>
		</tr>
		<tr>
			<th scope="row"><label for="banner_link"><?php esc_html_e( 'Ссылка кнопки', 'extrasport' ); ?></label></th>
			<td><input type="url" class="large-text" id="banner_link" name="banner_link" value="<?php echo esc_attr( $link ); ?>"></td>
		</tr>
	</table>
	<?php
}

/**
 * Save banner meta fields.
 *
 * @param int $post_id Post ID.
 * @return void
 */
function extrasport_save_banner_meta_box( $post_id ) {
	if ( ! isset( $_POST['extrasport_banner_meta_nonce'] ) ) {
		return;
	}

	if ( ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['extrasport_banner_meta_nonce'] ) ), 'extrasport_banner_meta' ) ) {
		return;
	}

	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}

	if ( ! current_user_can( 'edit_post', $post_id ) || 'banner' !== get_post_type( $post_id ) ) {
		return;
	}

	$template = sanitize_key( wp_unslash( $_POST['banner_template'] ?? '' ) );
	if ( $template && ! isset( extrasport_get_hero_banner_templates()[ $template ] ) ) {
		$template = '';
	}

	update_post_meta( $post_id, '_banner_template', $template );
	update_post_meta( $post_id, '_banner_title_line_1', sanitize_text_field( wp_unslash( $_POST['banner_title_line_1'] ?? '' ) ) );
	update_post_meta( $post_id, '_banner_title_line_2', sanitize_text_field( wp_unslash( $_POST['banner_title_line_2'] ?? '' ) ) );
	update_post_meta( $post_id, '_banner_subtitle_line_1', sanitize_text_field( wp_unslash( $_POST['banner_subtitle_line_1'] ?? '' ) ) );
	update_post_meta( $post_id, '_banner_subtitle_line_2', sanitize_text_field( wp_unslash( $_POST['banner_subtitle_line_2'] ?? '' ) ) );
	update_post_meta( $post_id, '_banner_price', sanitize_text_field( wp_unslash( $_POST['banner_price'] ?? '' ) ) );
	update_post_meta( $post_id, '_banner_cta', sanitize_text_field( wp_unslash( $_POST['banner_cta'] ?? '' ) ) );
	update_post_meta( $post_id, '_banner_link', esc_url_raw( wp_unslash( $_POST['banner_link'] ?? '' ) ) );
}
add_action( 'save_post_banner', 'extrasport_save_banner_meta_box' );
